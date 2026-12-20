import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/public';
import { AppointmentManager } from '@/components/appointment-manager';
import { CatalogueManager } from '@/components/catalogue-manager';
import { MessageManager, type ContactMessage } from '@/components/message-manager';
import { SettingsManager, type SettingsRows } from '@/components/settings-manager';
import { OrderManager, type OrderRow } from '@/components/order-manager';
import { ShopSettingsManager } from '@/components/shop-settings-manager';


export default async function Admin() {
  if (!isSupabaseConfigured()) return <section className="section"><div className="container" style={{ maxWidth: 560, textAlign: 'center' }}><h1 className="serif" style={{ fontSize: 46 }}>Salon workspace</h1><p className="muted">The workspace opens as soon as the salon connects its database.</p></div></section>;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return <section className="section"><div className="container"><h1 className="serif">Salon administration</h1><p>Please <Link href="/login?next=/admin" style={{ color: 'var(--rose)' }}>sign in</Link> with an authorised salon account.</p></div></section>;

  const { data: profile } = await supabase.from('profiles').select('role,full_name').eq('id', user.id).maybeSingle();
  if (!profile || !['owner', 'manager', 'staff'].includes(profile.role)) return <section className="section"><div className="container"><h1 className="serif">Access restricted</h1><p>Your account is not assigned a salon staff role.</p></div></section>;

  const [{ count: appointmentCount }, { count: products }, { count: services }, { data: appointmentRows, error: appointmentError }] = await Promise.all([
    supabase.from('appointments').select('*', { count: 'exact', head: true }),
    supabase.from('products').select('*', { count: 'exact', head: true }),
    supabase.from('services').select('*', { count: 'exact', head: true }),
    supabase.from('appointments').select('id,customer_id,service_id,staff_id,requested_at,status,customer_note').order('requested_at', { ascending: false }).limit(30),
  ]);

  const rows = appointmentRows || [];
  const customerIds = [...new Set(rows.map((row) => row.customer_id))];
  const serviceIds = [...new Set(rows.map((row) => row.service_id))];
  const staffIds = [...new Set(rows.map((row) => row.staff_id).filter((id): id is string => Boolean(id)))];
  const [{ data: customers }, { data: serviceData }, { data: staffData }] = await Promise.all([
    customerIds.length ? supabase.from('profiles').select('id,full_name,phone,preferred_language').in('id', customerIds) : Promise.resolve({ data: [] }),
    serviceIds.length ? supabase.from('services').select('id,name').in('id', serviceIds) : Promise.resolve({ data: [] }),
    staffIds.length ? supabase.from('staff_members').select('id,display_name').in('id', staffIds) : Promise.resolve({ data: [] }),
  ]);
  const customerMap = new Map((customers || []).map((item) => [item.id, item]));
  const serviceMap = new Map((serviceData || []).map((item) => [item.id, item.name]));
  const staffMap = new Map((staffData || []).map((item) => [item.id, item.display_name]));
  const appointments = rows.map((row) => ({
    id: row.id,
    requested_at: row.requested_at,
    status: row.status,
    customer_note: row.customer_note,
    customer_name: customerMap.get(row.customer_id)?.full_name || 'Customer',
    customer_phone: customerMap.get(row.customer_id)?.phone || null,
    customer_language: customerMap.get(row.customer_id)?.preferred_language || null,
    service_name: serviceMap.get(row.service_id) || 'Salon service',
    staff_name: row.staff_id ? staffMap.get(row.staff_id) || null : null,
  }));

  const canManage = ['owner', 'manager'].includes(profile.role);
  const isOwner = profile.role === 'owner';
  const [{ data: messageRows }, { data: settingRows }] = await Promise.all([
    supabase.from('contact_messages').select('id,sender_name,sender_email,sender_phone,subject,message,status,created_at').order('created_at', { ascending: false }).limit(40),
    isOwner ? supabase.from('site_settings').select('key,value').in('key', ['public_business_profile', 'public_contact', 'public_social_links']) : Promise.resolve({ data: [] }),
  ]);
  const settings = Object.fromEntries((settingRows || []).map(r => [r.key, r.value])) as SettingsRows;
  const [{ data: orderData }, { count: ordersToHandle }, shopSetting] = await Promise.all([
    supabase.from('orders').select('id,order_number,status,payment_status,payment_method,fulfilment,subtotal_dzd,delivery_fee_dzd,total_dzd,customer_id,customer_phone,customer_note,address_snapshot,created_at,order_items(product_name_snapshot,quantity,line_total_dzd)').order('created_at', { ascending: false }).limit(40),
    supabase.from('orders').select('*', { count: 'exact', head: true }).in('status', ['pending', 'processing']),
    isOwner ? supabase.from('site_settings').select('value').eq('key', 'public_shop').maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const orderCustomerIds = [...new Set((orderData || []).map(o => o.customer_id))];
  const { data: orderCustomers } = orderCustomerIds.length ? await supabase.from('profiles').select('id,full_name').in('id', orderCustomerIds) : { data: [] };
  const orderCustomerMap = new Map((orderCustomers || []).map(c => [c.id, c.full_name]));
  const orders: OrderRow[] = (orderData || []).map(o => ({ ...o, customer_name: orderCustomerMap.get(o.customer_id) || 'Customer', items: o.order_items ?? [] })) as unknown as OrderRow[];
  const [catalogueServices, catalogueProducts, serviceCategories, productCategories] = canManage ? await Promise.all([
    supabase.from('services').select('id,name,slug,short_description,description,duration_minutes,price_dzd,image_url,category_id,is_active,translations').order('created_at', { ascending: false }),
    supabase.from('products').select('id,name,slug,sku,brand,description,price_dzd,compare_at_price_dzd,stock_quantity,image_url,category_id,is_featured,is_active,translations').order('created_at', { ascending: false }),
    supabase.from('service_categories').select('id,name').eq('is_active', true).order('display_order'),
    supabase.from('product_categories').select('id,name').eq('is_active', true).order('display_order'),
  ]) : [{ data: [] }, { data: [] }, { data: [] }, { data: [] }];

  return <section className="section"><div className="container">
    <div className="eyebrow">Management workspace</div>
    <h1 className="serif" style={{ fontSize: 48 }}>Welcome, {profile.full_name || 'Salon team'}</h1>
    <p style={{ color: 'var(--muted)' }}>Your role: {profile.role}. Appointment visibility follows your staff permissions.</p>
    <div className="admin-stats">
      {([['Appointments', appointmentCount], ['Orders to handle', ordersToHandle], ['Products', products], ['Services', services]] as const).map(([label, value]) => <div className="card" key={label} style={{ padding: 25 }}><div className="eyebrow">{label}</div><div className="serif" style={{ fontSize: 42 }}>{value ?? 0}</div></div>)}
    </div>
    <div style={{ marginTop: 42 }}>
      <div className="eyebrow">Customer requests</div>
      <h2 className="serif" style={{ fontSize: 34, fontWeight: 500, marginTop: 8 }}>Appointments</h2>
      {appointmentError ? <div className="notice">Could not load appointments. Check the database migration and staff permissions.</div> : <AppointmentManager appointments={appointments} canManage={canManage} />}
    </div>
    <div style={{ marginTop: 42 }}>
      <div className="eyebrow">From the Contact page</div>
      <h2 className="serif" style={{ fontSize: 34, fontWeight: 500, margin: '8px 0 16px' }}>Customer messages</h2>
      <MessageManager messages={(messageRows || []) as ContactMessage[]} />
    </div>
    <div style={{ marginTop: 42 }}>
      <div className="eyebrow">From the beauty shop</div>
      <h2 className="serif" style={{ fontSize: 34, fontWeight: 500, margin: '8px 0 16px' }}>Shop orders</h2>
      <OrderManager orders={orders} canManage={canManage} />
    </div>
    {canManage && <CatalogueManager services={(catalogueServices.data || []) as never} products={(catalogueProducts.data || []) as never} serviceCategories={(serviceCategories.data || []) as never} productCategories={(productCategories.data || []) as never} />}
    {isOwner && <div style={{ marginTop: 42 }}>
      <div className="eyebrow">Shown on the public website</div>
      <h2 className="serif" style={{ fontSize: 34, fontWeight: 500, margin: '8px 0 0' }}>Salon details</h2>
      <SettingsManager initial={settings} />
    </div>}
    {isOwner && <div style={{ marginTop: 42 }}>
      <div className="eyebrow">Beauty shop</div>
      <h2 className="serif" style={{ fontSize: 34, fontWeight: 500, margin: '8px 0 0' }}>Shop settings</h2>
      <ShopSettingsManager initial={shopSetting.data?.value} />
    </div>}
    {!canManage && <p style={{ color: 'var(--muted)', fontSize: 12, marginTop: 18 }}>Staff accounts can view appointments permitted by their assignments. Ask an owner or manager to change appointment statuses and catalogue items.</p>}
    <div className="notice" style={{ marginTop: 25 }}>Everything here is saved to the salon database and protected by row-level security. Changes to services, products and salon details appear on the public website straight away. Booking conflict prevention and automatic customer notifications are not part of this release.</div>
  </div></section>;
}
