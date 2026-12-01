import React, {useEffect,useState} from 'react';
import {Routes,Route,Navigate,useNavigate,useLocation} from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
  BrainCircuit,
  Settings,
  LogOut,
  Plus,
  Search,
  ArrowUpRight,
  Menu,
  Sparkles,
  Pencil,
  Trash2,
  X,
  Image as ImageIcon
} from 'lucide-react';
import {api,token} from './api';

function Auth({mode='login',onDone}) {
 const [form,setForm]=useState({username:'',email:'',password:'',business_name:''}); const [err,setErr]=useState('');
 const nav=useNavigate();
 async function submit(e){e.preventDefault();setErr('');try{
  if(mode==='register') await api('/auth/register/',{method:'POST',body:JSON.stringify(form)});
  const data=await api('/auth/token/',{method:'POST',body:JSON.stringify({username:form.username,password:form.password})});
  localStorage.setItem('nexora_access',data.access);localStorage.setItem('nexora_refresh',data.refresh);onDone();nav('/');
 }catch(x){setErr(x.message)}}
 return <div className="auth-wrap"><div className="auth-card"><div className="brand-mark">N<span>✦</span></div><h1>{mode==='register'?'Create your workspace':'Welcome back'}</h1><p>Run your business smarter with NEXORA.</p><form onSubmit={submit}>
 {mode==='register'&&<><input placeholder="Business name" required value={form.business_name} onChange={e=>setForm({...form,business_name:e.target.value})}/><input placeholder="Email" type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></>}
 <input placeholder="Username" required value={form.username} onChange={e=>setForm({...form,username:e.target.value})}/><input placeholder="Password (min. 8 characters)" type="password" required value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/>
 {err&&<div className="error">{err}</div>}<button className="primary full">{mode==='register'?'Create account':'Sign in'}</button></form><button className="text-btn" onClick={()=>nav(mode==='register'?'/login':'/register')}>{mode==='register'?'Already have an account? Sign in':'New to NEXORA? Create account'}</button></div></div>
}
function PublicStore() {
  const location = useLocation();
  const businessId = location.pathname.split('/')[2];

  const [store, setStore] = useState(null);
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);
  const [saving, setSaving] = useState(false);

  const [customer, setCustomer] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    note: ''
  });

  useEffect(() => {
    async function loadStore() {
      try {
        const result = await api(`/store/${businessId}/`);

        setStore(result);
        setProducts(result.products || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadStore();
  }, [businessId]);

  function addToCart(product) {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);

      if (existing) {
        if (existing.quantity >= product.stock) {
          alert('Maximum available stock reached.');
          return prev;
        }

        return prev.map(item =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...prev, { ...product, quantity: 1 }];
    });
  }

  function updateQuantity(id, quantity) {
    setCart(prev =>
      prev.map(item =>
        item.id === id
          ? {
              ...item,
              quantity: Math.min(
                item.stock,
                Math.max(1, Number(quantity) || 1)
              )
            }
          : item
      )
    );
  }

  function removeFromCart(id) {
    setCart(prev => prev.filter(item => item.id !== id));
  }

  const total = cart.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity,
    0
  );

  async function checkout(e) {
    e.preventDefault();

    if (!cart.length) {
      alert('Your cart is empty.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      const result = await api(`/store/${businessId}/checkout/`, {
        method: 'POST',
        body: JSON.stringify({
          ...customer,
          items: cart.map(item => ({
            product: item.id,
            quantity: item.quantity
          }))
        })
      });

      setSuccess(result);
      setCart([]);

      setCustomer({
        name: '',
        phone: '',
        email: '',
        address: '',
        note: ''
      });

    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div style={{padding: 50, textAlign: 'center'}}>
      Loading store...
    </div>;
  }

  if (error && !store) {
    return <div style={{padding: 50, textAlign: 'center'}}>
      <h2>Store unavailable</h2>
      <p>{error}</p>
    </div>;
  }

  if (success) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        background: '#090909',
        color: '#fff',
        padding: 20
      }}>
        <div style={{
          background: '#171717',
          padding: 40,
          borderRadius: 18,
          textAlign: 'center',
          maxWidth: 450,
          width: '100%'
        }}>
          <h1 style={{color: '#4ade80'}}>✓ Order Successful!</h1>
          <h2>{store.store_name}</h2>
          <p>Thank you for your order.</p>
          <h3>Order #{success.order_id}</h3>
          <h2>৳ {success.total}</h2>
          <p>Status: {success.status}</p>

          <button
            className="primary"
            onClick={() => setSuccess(null)}
          >
            Continue Shopping
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: '#090909',
      color: '#f4f1eb',
      padding: '30px 5%',
      fontFamily: 'Arial, sans-serif'
    }}>

      {/* STORE BANNER */}
{store?.banner && (
  <div style={{
    width: '100%',
    height: 280,
    borderRadius: 18,
    overflow: 'hidden',
    marginBottom: 30
  }}>
    <img
      src={store.banner}
      alt="Store Banner"
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover'
      }}
    />
  </div>
)}

{/* STORE HEADER */}
<header style={{
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginBottom: 40,
  flexWrap: 'wrap',
  gap: 20
}}>

  <div style={{
    display: 'flex',
    alignItems: 'center',
    gap: 18
  }}>

    {store?.logo && (
      <img
        src={store.logo}
        alt="Store Logo"
        style={{
          width: 85,
          height: 85,
          borderRadius: 15,
          objectFit: 'cover'
        }}
      />
    )}

    <div>
      <h1 style={{margin: 0}}>
        {store?.store_name}
      </h1>

      <p style={{
        color: '#aaa',
        marginTop: 8
      }}>
        {store?.description || 'Welcome to our online store'}
      </p>
    </div>

  </div>

  <div style={{
    background: '#171717',
    padding: '12px 20px',
    borderRadius: 10
  }}>
    🛒 Cart: {cart.reduce(
      (sum, item) => sum + item.quantity, 0
    )} items
  </div>

</header>

      <h2>Our Products</h2>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))',
        gap: 20,
        marginBottom: 50
      }}>
        {products.map(product => (
          <div key={product.id} style={{
            background: '#171717',
            borderRadius: 14,
            overflow: 'hidden',
            border: '1px solid #292929'
          }}>
            {product.image || product.image_url ? (
              <img
                src={product.image || product.image_url}
                alt={product.name}
               style={{
  width: '100%',
  height: 190,
  objectFit: 'cover',
  transition: 'transform 0.4s ease',
  cursor: 'zoom-in'
}}
onMouseEnter={e => {
  e.currentTarget.style.transform = 'scale(1.1)';
}}
onMouseLeave={e => {
  e.currentTarget.style.transform = 'scale(1)';
}}
              />
            ) : (
              <div style={{
                height: 190,
                display: 'grid',
                placeItems: 'center',
                background: '#222',
                fontSize: 45
              }}>
                📦
              </div>
            )}

            <div style={{padding: 18}}>
              <h3>{product.name}</h3>

              <p style={{color: '#aaa', minHeight: 40}}>
                {product.description || 'Quality product'}
              </p>

              <h2>৳ {product.price}</h2>

              <small style={{color: '#aaa'}}>
                Stock: {product.stock}
              </small>

              <button
                className="primary"
                style={{width: '100%', marginTop: 15}}
                onClick={() => addToCart(product)}
              >
                <Plus size={16}/> Add to Cart
              </button>
            </div>
          </div>
        ))}
      </div>

      {!products.length && (
        <p>No products available right now.</p>
      )}

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))',
        gap: 30
      }}>

        <section style={{
          background: '#171717',
          padding: 22,
          borderRadius: 14
        }}>
          <h2>Shopping Cart</h2>

          {cart.length ? cart.map(item => (
            <div key={item.id} style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 10,
              padding: '15px 0',
              borderBottom: '1px solid #333',
              flexWrap: 'wrap'
            }}>
              <div>
                <b>{item.name}</b>
                <p>৳ {item.price} each</p>
              </div>

              <input
                type="number"
                min="1"
                max={item.stock}
                value={item.quantity}
                onChange={e =>
                  updateQuantity(item.id, e.target.value)
                }
                style={{width: 65}}
              />

              <button
                className="secondary"
                onClick={() => removeFromCart(item.id)}
              >
                <Trash2 size={15}/>
              </button>
            </div>
          )) : <p>Your cart is empty.</p>}

          <h2>Total: ৳ {total.toFixed(2)}</h2>
        </section>

        <section style={{
          background: '#171717',
          padding: 22,
          borderRadius: 14
        }}>
          <h2>Checkout</h2>
          <p style={{color: '#aaa'}}>
            No account or login required.
          </p>

          <form onSubmit={checkout}>
            <input
              placeholder="Your full name"
              required
              value={customer.name}
              onChange={e => setCustomer({
                ...customer,
                name: e.target.value
              })}
              style={{width: '100%', marginBottom: 12, padding: 12}}
            />

            <input
              placeholder="Phone number"
              required
              value={customer.phone}
              onChange={e => setCustomer({
                ...customer,
                phone: e.target.value
              })}
              style={{width: '100%', marginBottom: 12, padding: 12}}
            />

            <input
              type="email"
              placeholder="Email (optional)"
              value={customer.email}
              onChange={e => setCustomer({
                ...customer,
                email: e.target.value
              })}
              style={{width: '100%', marginBottom: 12, padding: 12}}
            />

            <textarea
              placeholder="Delivery address"
              required
              rows="3"
              value={customer.address}
              onChange={e => setCustomer({
                ...customer,
                address: e.target.value
              })}
              style={{width: '100%', marginBottom: 12, padding: 12}}
            />

            <textarea
              placeholder="Order note (optional)"
              rows="2"
              value={customer.note}
              onChange={e => setCustomer({
                ...customer,
                note: e.target.value
              })}
              style={{width: '100%', marginBottom: 12, padding: 12}}
            />

            {error && (
              <p style={{color: '#ff7777'}}>{error}</p>
            )}

            <button
              type="submit"
              className="primary"
              style={{width: '100%'}}
              disabled={saving || !cart.length}
            >
              {saving ? 'Placing Order...' : 'Place Order'}
            </button>
          </form>
        </section>

      </div>

      <footer style={{
        textAlign: 'center',
        padding: 30,
        color: '#777'
      }}>
        Powered by NEXORA — Smart Business. Smarter Growth.
      </footer>

    </div>
  );
}
function App(){
    function BusinessSettings() {
  const [business, setBusiness] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const [logo, setLogo] = useState(null);
  const [banner, setBanner] = useState(null);

  useEffect(() => {
    api('/business/')
      .then(setBusiness)
      .catch(err => setMessage(err.message));
  }, []);

  async function saveBusiness(e) {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    const formData = new FormData();

    formData.append('name', business.name);
    formData.append('description', business.description || '');
    formData.append('currency', business.currency || 'BDT');

    if (logo) formData.append('logo', logo);
    if (banner) formData.append('banner', banner);

    try {
      const updated = await api('/business/', {
        method: 'PATCH',
        body: formData
      });

      setBusiness(updated);
      setLogo(null);
      setBanner(null);
      setMessage('Store settings updated successfully!');
    } catch (err) {
      setMessage(err.message);
    }

    setSaving(false);
  }

    if (!business) {
  return (
    <div className="panel">
      {message ? (
        <p style={{color: 'red'}}>Error: {message}</p>
      ) : (
        <p>Loading store settings...</p>
      )}
    </div>
  );
}

  return (
    <div className="panel">
      <h2>Store Profile</h2>
      <p className="muted">
        Customize your public NEXORA store.
      </p>

      <form onSubmit={saveBusiness}>

        <label>Store Name</label>
        <input
          value={business.name || ''}
          onChange={e =>
            setBusiness({...business, name: e.target.value})
          }
          required
        />

        <label>Store Description</label>
        <textarea
          value={business.description || ''}
          onChange={e =>
            setBusiness({...business, description: e.target.value})
          }
          rows="4"
        />

        <label>Store Logo</label>
        <input
          type="file"
          accept="image/*"
          onChange={e => setLogo(e.target.files[0])}
        />

        <label>Store Banner</label>
        <input
          type="file"
          accept="image/*"
          onChange={e => setBanner(e.target.files[0])}
        />

        <label>Currency</label>
        <input
          value={business.currency || 'BDT'}
          onChange={e =>
            setBusiness({...business, currency: e.target.value})
          }
        />

        {message && <p>{message}</p>}

        <button className="primary" type="submit" disabled={saving}>
          {saving ? 'Saving...' : 'Save Store Settings'}
        </button>

      </form>
    </div>
  );
}
     const location = useLocation();
 const [authed,setAuthed]=useState(!!token()); const [page,setPage]=useState('Dashboard'); 
 const [data,setData]=useState({}); 
 const [business, setBusiness] = useState(null);
 const [products,setProducts]=useState([]);
const [showProductForm, setShowProductForm] = useState(false);
const [editingProduct, setEditingProduct] = useState(null);
const [searchProduct, setSearchProduct] = useState('');
const [productForm, setProductForm] = useState({
  name: '',
  sku: '',
  description: '',
  price: '',
  stock: '',
  image: null
});
const [previewImage, setPreviewImage] = useState('');
const [savingProduct, setSavingProduct] = useState(false);
const [orders,setOrders]=useState([]); const [customers,setCustomers]=useState([]); const [selectedCustomer, setSelectedCustomer] = useState(null);
const [searchCustomer, setSearchCustomer] = useState('');
const [showOrderForm, setShowOrderForm] = useState(false);

const [orderForm, setOrderForm] = useState({
  customer: '',
  note: '',
  items: [
    { product: '', quantity: 1 }
  ]
});

const [savingOrder, setSavingOrder] = useState(false);
 const [mobile,setMobile]=useState(false);
 const filteredCustomers = customers.filter(c =>
  `${c.name} ${c.email || ''} ${c.phone || ''}`
    .toLowerCase()
    .includes(searchCustomer.toLowerCase())
);
 const nav=useNavigate();
 async function load() {
  try {
    const [d, p, o, c, b] = await Promise.all([
      api('/dashboard/summary/'),
      api('/products/'),
      api('/orders/'),
      api('/customers/'),
      api('/business/')
    ]);

    setData(d);
    setProducts(p);
    setOrders(o);
    setCustomers(c);
    setBusiness(b);

  } catch (e) {
    if (e.message.includes('token') || e.message.includes('credentials')) {
      logout();
    }
  }
}
 function logout(){localStorage.removeItem('nexora_access');localStorage.removeItem('nexora_refresh');setAuthed(false);nav('/login')}
 useEffect(()=>{if(authed)load()},[authed]);
 const menu=[['OVERVIEW',[['Dashboard',LayoutDashboard],['Analytics',ArrowUpRight]]],['BUSINESS',[['Products',Package],['Orders',ShoppingBag],['Customers',Users]]],['AI STUDIO',[['AI Assistant',BrainCircuit],['Product AI',Sparkles]]],['SYSTEM',[['Settings',Settings]]]];
 function addProduct() {
  setEditingProduct(null);

  setProductForm({
    name: '',
    sku: '',
    description: '',
    price: '',
    stock: '',
    image: null
  });

  setPreviewImage('');
  setShowProductForm(true);
}

function editProduct(product) {
  setEditingProduct(product);

  setProductForm({
    name: product.name || '',
    sku: product.sku || '',
    description: product.description || '',
    price: product.price || '',
    stock: product.stock || '',
    image: null
  });

  setPreviewImage(product.image || product.image_url || '');
  setShowProductForm(true);
}

function handleImageChange(e) {
  const file = e.target.files?.[0];

  if (!file) return;

  if (!file.type.startsWith('image/')) {
    alert('Please select a valid image.');
    return;
  }

  setProductForm(prev => ({
    ...prev,
    image: file
  }));

  setPreviewImage(URL.createObjectURL(file));
}

async function saveProduct(e) {
  e.preventDefault();

  if (!productForm.name.trim()) {
    alert('Product name is required.');
    return;
  }

  const formData = new FormData();

  formData.append('name', productForm.name);
  formData.append('sku', productForm.sku);
  formData.append('description', productForm.description);
  formData.append('price', productForm.price || '0');
  formData.append('stock', productForm.stock || '0');

  if (productForm.image) {
    formData.append('image', productForm.image);
  }

  setSavingProduct(true);

  try {
    if (editingProduct) {
      await api(`/products/${editingProduct.id}/`, {
        method: 'PATCH',
        body: formData
      });
    } else {
      await api('/products/', {
        method: 'POST',
        body: formData
      });
    }

    setShowProductForm(false);
    setEditingProduct(null);
    setPreviewImage('');

    await load();

  } catch (error) {
    alert(error.message);
  } finally {
    setSavingProduct(false);
  }
}

async function deleteProduct(id) {
  if (!window.confirm('Are you sure you want to delete this product?')) {
    return;
  }

  try {
    await api(`/products/${id}/`, {
      method: 'DELETE'
    });

    await load();

  } catch (error) {
    alert(error.message);
  }
}
function addOrder() {
  if (!customers.length) {
    alert('Please add a customer before creating an order.');
    setPage('Customers');
    return;
  }

  if (!products.length) {
    alert('Please add a product before creating an order.');
    setPage('Products');
    return;
  }

  setOrderForm({
    customer: '',
    note: '',
    items: [
      { product: '', quantity: 1 }
    ]
  });

  setShowOrderForm(true);
}

function updateOrderItem(index, field, value) {
  setOrderForm(prev => ({
    ...prev,
    items: prev.items.map((item, i) =>
      i === index ? { ...item, [field]: value } : item
    )
  }));
}

function addOrderItem() {
  setOrderForm(prev => ({
    ...prev,
    items: [
      ...prev.items,
      { product: '', quantity: 1 }
    ]
  }));
}

function removeOrderItem(index) {
  setOrderForm(prev => ({
    ...prev,
    items: prev.items.filter((_, i) => i !== index)
  }));
}

async function saveOrder(e) {
  e.preventDefault();

  if (!orderForm.customer) {
    alert('Please select a customer.');
    return;
  }

  if (
    orderForm.items.some(item =>
      !item.product || Number(item.quantity) < 1
    )
  ) {
    alert('Please select products and valid quantities.');
    return;
  }

  const payload = {
    customer: Number(orderForm.customer),
    note: orderForm.note,
    items: orderForm.items.map(item => ({
      product: Number(item.product),
      quantity: Number(item.quantity)
    }))
  };

  setSavingOrder(true);

  try {
    await api('/orders/', {
      method: 'POST',
      body: JSON.stringify(payload)
    });

    setShowOrderForm(false);

    await load();

    alert('Order created successfully!');

  } catch (error) {
    alert(error.message);
  } finally {
    setSavingOrder(false);
  }
} 
async function updateOrderStatus(orderId, newStatus) {
  try {
    await api(`/orders/${orderId}/`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: newStatus
      })
    });

    await load();
    alert('Order status updated successfully!');
  } catch (error) {
    alert(error.message);
  }
}
function addCustomer(){const name=prompt('Customer name?');if(!name)return;api('/customers/',{method:'POST',body:JSON.stringify({name})}).then(load).catch(e=>alert(e.message))}
async function editCustomer(customer) {
  const newName = prompt('Enter customer name:', customer.name);

  if (!newName || !newName.trim()) return;

  try {
    await api(`/customers/${customer.id}/`, {
      method: 'PATCH',
      body: JSON.stringify({
        name: newName.trim()
      })
    });

    await load();
    alert('Customer updated successfully!');
  } catch (error) {
    alert(error.message);
  }
}
async function deleteCustomer(id) {
  if (!window.confirm('Are you sure you want to delete this customer?')) {
    return;
  }

  try {
    await api(`/customers/${id}/`, {
      method: 'DELETE'
    });

    await load();
    alert('Customer deleted successfully!');
  } catch (error) {
    alert(error.message);
  }
}
 async function aiCopy(){const name=prompt('Product name for AI description?');if(!name)return;const details=prompt('Product details (optional)')||'';try{const r=await api('/ai/product-copy/',{method:'POST',body:JSON.stringify({name,details})});alert(r.description)}catch(e){alert(e.message)}}
 if (location.pathname.startsWith('/store/')) {
  return <PublicStore />;
}
 if(!authed)return <Routes><Route path="/register" element={<Auth mode="register" onDone={()=>setAuthed(true)}/>}/><Route path="*" element={<Auth onDone={()=>setAuthed(true)}/>}/></Routes>;
 return <div className="app-shell">
 <aside className={`sidebar ${mobile?'show':''}`}><div className="logo"><div className="logo-icon">N</div><div>NEXORA<small>BUSINESS OS</small></div></div>
 {menu.map(([group,items])=><div className="nav-group" key={group}><label>{group}</label>{items.map(([n,I])=><button key={n} className={`nav-item ${page===n?'active':''}`} onClick={()=>{setPage(n);setMobile(false)}}><I size={18}/>{n}</button>)}</div>)}
 <div className="sidebar-bottom"><div className="upgrade"><Sparkles size={18}/><b>Unlock more with AI</b><p>Grow your business with smarter tools.</p><button onClick={()=>setPage('Product AI')}>Explore AI</button></div><button className="nav-item" onClick={logout}><LogOut size={18}/>Sign out</button></div></aside>
 <main className="main"><header className="topbar"><button className="mobile-menu" onClick={()=>setMobile(!mobile)}><Menu/></button><div className="crumb">Workspace <span>/</span> {page}</div><div className="top-right"><span className="status-dot"></span> All systems operational <div className="avatar">N</div></div></header>
 <section className="content"> <div className="page-head">
  <div>
    <div className="eyebrow">YOUR BUSINESS AT A GLANCE</div>
    <h1>{page}</h1>
    <p>
      Welcome to your NEXORA workspace. Here's what's happening today.
    </p>
  </div>

  <div className="head-actions">
    <button className="secondary" onClick={load}>
      Refresh
    </button>

    <button
      className="secondary"
      disabled={!business?.id}
      onClick={async () => {
        const storeLink = `${window.location.origin}/store/${business.id}`;

        try {
          await navigator.clipboard.writeText(storeLink);
          alert(`Store link copied successfully!\n${storeLink}`);
        } catch (error) {
          window.prompt("Copy your store link:", storeLink);
        }
      }}
    >
      Share My Store
    </button>

    <button className="primary" onClick={addProduct}>
      <Plus size={17} /> Add product
    </button>
  </div>
</div>
 {page==='Dashboard'&&<><div className="stats"><Stat title="Total revenue" value={`৳ ${Number(data.revenue||0).toLocaleString()}`} note="From non-cancelled orders"/><Stat title="Total orders" value={data.order_count??'—'} note="All order statuses"/><Stat title="Products" value={data.product_count??'—'} note="In your catalogue"/><Stat title="Customers" value={data.customer_count??'—'} note="Customer records"/></div><div className="grid-two"><div className="panel"><div className="panel-head"><div><h3>Recent orders</h3><p>Your latest customer activity</p></div><button className="link-btn" onClick={()=>setPage('Orders')}>View all <ArrowUpRight size={15}/></button></div><OrdersTable rows={data.recent_orders||[]}/></div><div className="panel"><div className="panel-head"><div><h3>Low stock</h3><p>Products that need attention</p></div></div>{(data.low_stock||[]).length?(data.low_stock||[]).map(p=><div className="stock-row" key={p.id}><div className="product-thumb">{p.name?.[0]}</div><div className="grow"><b>{p.name}</b><small>SKU: {p.sku||'—'}</small></div><span className="stock-pill">{p.stock} left</span></div>):<Empty text="No low-stock products. Add products to monitor inventory."/>}</div></div></>}
 {page === 'Products' && (
  <div className="panel">

    <div className="panel-head">
      <div>
        <h3>Product catalogue</h3>
        <p>Manage your store inventory</p>
      </div>

      <button className="primary" onClick={addProduct}>
        <Plus size={16}/> Add product
      </button>
    </div>

    <div style={{
      padding: '16px',
      display: 'flex',
      gap: '10px',
      alignItems: 'center'
    }}>
      <Search size={18}/>

      <input
        type="text"
        placeholder="Search products..."
        value={searchProduct}
        onChange={e => setSearchProduct(e.target.value)}
        style={{
          width: '100%',
          padding: '12px',
          borderRadius: '8px',
          border: '1px solid #333',
          background: '#171717',
          color: '#fff'
        }}
      />
    </div>

    <ProductsTable
      rows={products.filter(p =>
        `${p.name} ${p.sku}`.toLowerCase()
          .includes(searchProduct.toLowerCase())
      )}
      onEdit={editProduct}
      onDelete={deleteProduct}
    />

  </div>
)}
 {page === 'Orders' && (
  <div className="panel">

    <div className="panel-head">
      <div>
        <h3>Orders</h3>
        <p>Review and manage customer orders</p>
      </div>

      <button className="primary" onClick={addOrder}>
        <Plus size={16}/> Create Order
      </button>
    </div>
  <OrdersTable
  rows={orders}
  onStatusChange={updateOrderStatus}
/>

  </div>
)}
 {page === 'Customers' && (
  <div className="panel">

    <div className="panel-head">
      <div>
        <h3>Customers</h3>
        <p>Your customer directory</p>
      </div>

      <button className="primary" onClick={addCustomer}>
        <Plus size={16}/> Add customer
      </button>
    </div>
<div style={{
  padding: '16px',
  display: 'flex',
  gap: '10px',
  alignItems: 'center'
}}>
  <Search size={18}/>

  <input
    type="text"
    placeholder="Search customers..."
    value={searchCustomer}
    onChange={e => setSearchCustomer(e.target.value)}
    style={{
      width: '100%',
      padding: '12px',
      borderRadius: '8px',
      border: '1px solid #333',
      background: '#171717',
      color: '#fff'
    }}
  />
</div>
    {filteredCustomers.length ? filteredCustomers.map(c => (
      <div className="stock-row" key={c.id}>

        <div className="product-thumb">
          {c.name?.[0]}
        </div>

        <div className="grow">
          <b>{c.name}</b>
          <small>{c.email || c.phone || 'No contact details'}</small>
        </div>
        <button
          className="secondary"
          onClick={() => setSelectedCustomer(c)}
        >
         View History
        </button>

        <button
          className="secondary"
          onClick={() => editCustomer(c)}
          title="Edit customer"
        >
          <Pencil size={15}/>
        </button>

        <button
          className="secondary"
          onClick={() => deleteCustomer(c.id)}
          title="Delete customer"
        >
          <Trash2 size={15}/>
        </button>

      </div>
    )) : (
      <Empty text={
  customers.length
    ? "No matching customers found."
    : "No customers yet. Add your first customer."
}/>
    )}

  </div>
)}
 {(page==='Product AI'||page==='AI Assistant')&&<div className="ai-panel"><div className="ai-icon"><Sparkles size={26}/></div><div className="eyebrow">NEXORA INTELLIGENCE</div><h2>Make your next move smarter.</h2><p>Generate product descriptions with AI. Add an OpenAI API key in the backend environment to enable live generation.</p><button className="primary" onClick={aiCopy}><Sparkles size={17}/> Generate product description</button></div>}
 {page==='Analytics'&&<div className="stats"><Stat title="Revenue" value={`৳ ${Number(data.revenue||0).toLocaleString()}`}/><Stat title="Orders" value={data.order_count||0}/><Stat title="Customers" value={data.customer_count||0}/><Stat title="Products" value={data.product_count||0}/></div>}
 {page === 'Settings' && <BusinessSettings />}
 {selectedCustomer && (
  <div className="modal-overlay">
    <div className="product-modal">

      <div className="modal-header">
        <div>
          <h2>{selectedCustomer.name}</h2>
          <p>Customer Purchase History</p>
        </div>

        <button
          className="modal-close"
          onClick={() => setSelectedCustomer(null)}
        >
          <X size={20}/>
        </button>
      </div>

      <div className="stats">
        <Stat
          title="Total Orders"
          value={selectedCustomer.total_orders || 0}
        />

        <Stat
          title="Total Purchase"
          value={`৳ ${selectedCustomer.total_purchase || 0}`}
        />
      </div>

      <h3 style={{marginTop: 25}}>Order History</h3>

      {selectedCustomer.order_history?.length ? (
        selectedCustomer.order_history.map(order => (
          <div className="stock-row" key={order.id}>
            <div className="grow">
              <b>Order #{order.id}</b>
              <small>
                {order.status.toUpperCase()} — ৳ {order.total}
              </small>

              {order.items?.map(item => (
                <small key={item.id}>
                  {item.product_name} × {item.quantity}
                </small>
              ))}
            </div>
          </div>
        ))
      ) : (
        <Empty text="No purchase history found."/>
      )}

    </div>
  </div>
)}
 {showProductForm && (
  <div className="modal-overlay">
    <div className="product-modal">

      <div className="modal-header">
        <div>
          <h2>{editingProduct ? 'Edit Product' : 'Add New Product'}</h2>
          <p>Manage your product information and inventory.</p>
        </div>

        <button
          type="button"
          className="modal-close"
          onClick={() => setShowProductForm(false)}
        >
          <X size={20}/>
        </button>
      </div>

      <form onSubmit={saveProduct}>

        <div className="image-upload-area">
          {previewImage ? (
            <img
              src={previewImage}
              alt="Product preview"
              className="image-preview"
            />
          ) : (
            <div className="image-placeholder">
              <ImageIcon size={35}/>
              <span>Upload Product Image</span>
            </div>
          )}

          <label className="upload-button">
            <Plus size={16}/> Choose Image

            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              hidden
            />
          </label>
        </div>

        <div className="form-grid">

          <div className="form-field full-width">
            <label>Product Name *</label>
            <input
              type="text"
              placeholder="Enter product name"
              required
              value={productForm.name}
              onChange={e => setProductForm({
                ...productForm,
                name: e.target.value
              })}
            />
          </div>

          <div className="form-field">
            <label>SKU</label>
            <input
              type="text"
              placeholder="Product SKU"
              value={productForm.sku}
              onChange={e => setProductForm({
                ...productForm,
                sku: e.target.value
              })}
            />
          </div>

          <div className="form-field">
            <label>Price (BDT) *</label>
            <input
              type="number"
              min="0"
              step="0.01"
              required
              placeholder="0.00"
              value={productForm.price}
              onChange={e => setProductForm({
                ...productForm,
                price: e.target.value
              })}
            />
          </div>

          <div className="form-field">
            <label>Stock Quantity</label>
            <input
              type="number"
              min="0"
              placeholder="0"
              value={productForm.stock}
              onChange={e => setProductForm({
                ...productForm,
                stock: e.target.value
              })}
            />
          </div>

          <div className="form-field full-width">
            <label>Description</label>
            <textarea
              rows="4"
              placeholder="Describe your product..."
              value={productForm.description}
              onChange={e => setProductForm({
                ...productForm,
                description: e.target.value
              })}
            />
          </div>

        </div>

        <div className="modal-actions">

          <button
            type="button"
            className="secondary"
            onClick={() => setShowProductForm(false)}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="primary"
            disabled={savingProduct}
          >
            {savingProduct
              ? 'Saving...'
              : editingProduct
                ? 'Update Product'
                : 'Save Product'}
          </button>

        </div>

      </form>

    </div>
  </div>
)}
 {showOrderForm && (
  <div className="modal-overlay">
    <div className="product-modal">

      <div className="modal-header">
        <div>
          <h2>Create New Order</h2>
          <p>Create an order for your customer.</p>
        </div>

        <button
          type="button"
          className="modal-close"
          onClick={() => setShowOrderForm(false)}
        >
          <X size={20}/>
        </button>
      </div>

      <form onSubmit={saveOrder}>

        <div className="form-field">
          <label>Select Customer *</label>

          <select
            required
            value={orderForm.customer}
            onChange={e => setOrderForm({
              ...orderForm,
              customer: e.target.value
            })}
          >
            <option value="">Choose customer</option>

            {customers.map(c => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div style={{marginTop: 25}}>
          <div className="modal-header">
            <h3>Order Products</h3>

            <button
              type="button"
              className="secondary"
              onClick={addOrderItem}
            >
              <Plus size={15}/> Add Item
            </button>
          </div>

          {orderForm.items.map((item, index) => {

            const selectedProduct = products.find(
              p => String(p.id) === String(item.product)
            );

            return (
              <div
                key={index}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '2fr 1fr auto',
                  gap: 12,
                  marginBottom: 15,
                  alignItems: 'end'
                }}
              >

                <div className="form-field">
                  <label>Product</label>

                  <select
                    required
                    value={item.product}
                    onChange={e =>
                      updateOrderItem(
                        index,
                        'product',
                        e.target.value
                      )
                    }
                  >
                    <option value="">Select product</option>

                    {products.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.name} — ৳ {p.price}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label>Quantity</label>

                  <input
                    type="number"
                    min="1"
                    max={selectedProduct?.stock || undefined}
                    required
                    value={item.quantity}
                    onChange={e =>
                      updateOrderItem(
                        index,
                        'quantity',
                        e.target.value
                      )
                    }
                  />
                </div>

                <button
                  type="button"
                  className="secondary"
                  onClick={() => removeOrderItem(index)}
                  disabled={orderForm.items.length === 1}
                  title="Remove item"
                >
                  <Trash2 size={16}/>
                </button>

              </div>
            );
          })}
        </div>

        <div className="form-field" style={{marginTop: 20}}>
          <label>Order Note</label>

          <textarea
            rows="3"
            placeholder="Additional order information..."
            value={orderForm.note}
            onChange={e => setOrderForm({
              ...orderForm,
              note: e.target.value
            })}
          />
        </div>

        <div style={{
          marginTop: 20,
          padding: 16,
          background: '#1b1b1b',
          borderRadius: 10
        }}>
          <span style={{color: '#aaa'}}>Estimated Total</span>

          <h2>
            ৳ {orderForm.items.reduce((total, item) => {
              const product = products.find(
                p => String(p.id) === String(item.product)
              );

              return total + (
                Number(product?.price || 0) *
                Number(item.quantity || 0)
              );
            }, 0).toLocaleString()}
          </h2>
        </div>

        <div className="modal-actions">

          <button
            type="button"
            className="secondary"
            onClick={() => setShowOrderForm(false)}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="primary"
            disabled={savingOrder}
          >
            {savingOrder ? 'Creating...' : 'Create Order'}
          </button>

        </div>

      </form>

    </div>
  </div>
)}
 <footer>© 2026 NEXORA <span>Smart Business. Smarter Growth.</span></footer></section></main></div>
}
function Stat({title,value,note}){return <div className="stat-card"><div className="stat-top"><span>{title}</span><span className="stat-mark">↗</span></div><strong>{value}</strong><small>{note||'Live workspace data'}</small></div>}
function Empty({text}){return <div className="empty">{text}</div>}
function OrdersTable({ rows, onStatusChange }) {
  const statuses = [
    'pending',
    'processing',
    'shipped',
    'delivered',
    'cancelled'
  ];

  return rows.length ? (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>ORDER</th>
            <th>CUSTOMER</th>
            <th>STATUS</th>
            <th>TOTAL</th>
            <th>UPDATE STATUS</th>
          </tr>
        </thead>

        <tbody>
          {rows.map(r => (
            <tr key={r.id}>
              <td>#{String(r.id).padStart(4, '0')}</td>
              <td>{r.customer_name || '—'}</td>
              <td>
                <span className={`badge ${r.status}`}>
                  {r.status}
                </span>
              </td>
              <td>৳ {r.total}</td>
              <td>
                <select
                  value={r.status}
                  onChange={e => onStatusChange(r.id, e.target.value)}
                >
                  {statuses.map(status => (
                    <option key={status} value={status}>
                      {status.toUpperCase()}
                    </option>
                  ))}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <Empty text="No orders yet. Your new orders will appear here." />
  );
}
function ProductsTable({ rows, onEdit, onDelete }) {
  return rows.length ? (

    <div className="table-wrap">

      <table>
        <thead>
          <tr>
            <th>IMAGE</th>
            <th>PRODUCT</th>
            <th>SKU</th>
            <th>PRICE</th>
            <th>STOCK</th>
            <th>STATUS</th>
            <th>ACTIONS</th>
          </tr>
        </thead>

        <tbody>
          {rows.map(p => (

            <tr key={p.id}>

              <td>
                {p.image || p.image_url ? (
                  <img
                    src={p.image || p.image_url}
                    alt={p.name}
                    style={{
                      width: '48px',
                      height: '48px',
                      objectFit: 'cover',
                      borderRadius: '8px'
                    }}
                  />
                ) : (
                  <div className="product-thumb">
                    {p.name?.[0]}
                  </div>
                )}
              </td>

              <td><b>{p.name}</b></td>

              <td>{p.sku || '—'}</td>

              <td>৳ {p.price}</td>

              <td>{p.stock}</td>

              <td>
                <span className={`badge ${p.is_active ? 'delivered' : 'cancelled'}`}>
                  {p.is_active ? 'Active' : 'Inactive'}
                </span>
              </td>

              <td>
                <button
                  className="secondary"
                  onClick={() => onEdit(p)}
                  title="Edit product"
                >
                  <Pencil size={15}/>
                </button>

                <button
                  className="secondary"
                  onClick={() => onDelete(p.id)}
                  title="Delete product"
                  style={{ marginLeft: '8px' }}
                >
                  <Trash2 size={15}/>
                </button>
              </td>

            </tr>

          ))}
        </tbody>
      </table>

    </div>

  ) : (
    <Empty text="No products found. Add your first product."/>
  );
}
export default App;
