import { useMemo, useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import {
  Route,
  Switch,
  useLocation,
  Router as WouterRouter,
} from 'wouter';
import {
  ArrowDownRight,
  ArrowRight,
  BadgeCheck,
  Hammer,
  House,
  MapPin,
  MessageCircle,
  Minus,
  PackageCheck,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { categories, products, type Product } from '@/data/catalog';

const queryClient = new QueryClient();

type Cart = Record<string, number>;

const STORAGE_KEY = 'home-fix-up-cart';
const pricedProductIds = new Set(products.filter((product) => product.price !== null).map((product) => product.id));
const formatPrice = (price: number) => `KES ${price.toLocaleString('en-KE')}`;

function readCart(): Cart {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') as Cart;
    if (!parsed || typeof parsed !== 'object') return {};
    return Object.fromEntries(
      Object.entries(parsed).filter(([id, quantity]) =>
        pricedProductIds.has(id) && Number.isInteger(quantity) && quantity > 0,
      ),
    );
  } catch {
    return {};
  }
}

function ProductMark({ kind }: { kind: Product['icon'] }) {
  const drawings: Record<Product['icon'], ReactNode> = {
    tap: <><path d="M7 8V5a2 2 0 0 1 2-2h6" /><path d="M15 3v4" /><path d="M5 8h14v4a3 3 0 0 1-3 3h-1v5h-4v-5h-1a5 5 0 0 1-5-5Z" /><path d="M19 11h2" /></>,
    bolt: <><path d="m13 2-3 8h6l-5 12 1-9H7l6-11Z" /></>,
    paint: <><path d="M3 7h18v5H3z" /><path d="M6 12v8h12v-8M9 16h6" /></>,
    tool: <><path d="m14.7 6.3 3 3M3 21l8.5-8.5M14 4a5 5 0 0 0 6 6l-5 5-6-6 5-5Z" /><path d="m5 19 2 2" /></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" /></>,
    pipe: <><path d="M4 4h8v5H9v6h6v-3h5v8h-8v-2H7a3 3 0 0 1-3-3V9h0z" /><path d="M4 4v5" /></>,
    brush: <><path d="M14 4 20 10l-8 8-6-6 8-8Z" /><path d="m6 12-3 3 6 6 3-3M4 18c0 2-1 3-3 3" /></>,
    tile: <><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" /></>,
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true" className="product-mark">{drawings[kind]}</svg>;
}

function Home() {
  const [cart, setCart] = useState<Cart>(readCart);
  const [category, setCategory] = useState('All items');
  const [query, setQuery] = useState('');
  const [cartOpen, setCartOpen] = useState(false);

  const filteredProducts = useMemo(() => products.filter((product) => {
    const matchesCategory = category === 'All items' || product.category === category;
    const needle = query.trim().toLowerCase();
    const matchesSearch = !needle || `${product.name} ${product.category} ${product.detail ?? ''}`.toLowerCase().includes(needle);
    return matchesCategory && matchesSearch;
  }), [category, query]);
  const cartProducts = products.filter(
    (product): product is Product & { price: number } => product.price !== null && cart[product.id] > 0,
  );
  const itemCount = Object.values(cart).reduce((total, quantity) => total + quantity, 0);
  const cartTotal = cartProducts.reduce((total, product) => total + product.price * cart[product.id], 0);

  function updateCart(id: string, change: number) {
    setCart((current) => {
      const next = { ...current };
      const quantity = (next[id] || 0) + change;
      if (quantity <= 0) delete next[id];
      else next[id] = quantity;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Keep the in-memory cart working if browser storage is unavailable.
      }
      return next;
    });
  }

  function removeFromCart(id: string) {
    setCart((current) => {
      const next = { ...current };
      delete next[id];
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Keep the in-memory cart working if browser storage is unavailable.
      }
      return next;
    });
  }

  const checkoutMessage = [
    'Hello Home fix up Hardware, I would like to check availability and confirm current prices for:',
    '',
    ...cartProducts.map((product) => `• ${product.name} — ${cart[product.id]} ${product.unit} × ${formatPrice(product.price)} = ${formatPrice(product.price * cart[product.id])}`),
    '',
    `Catalog subtotal: ${formatPrice(cartTotal)}`,
    'Please confirm availability and prices on WhatsApp. Thank you.',
  ].join('\n');
  const whatsappUrl = `https://wa.me/254707156062?text=${encodeURIComponent(checkoutMessage)}`;

  return (
    <main className="storefront">
      <div className="topline">
        <span>Downtown Nairobi · Mfangano Street</span>
        <span className="topline-note"><BadgeCheck size={14} /> Local hardware, straight answers</span>
      </div>
      <header className="site-header">
        <a href="/" className="brand-lockup" aria-label="Home fix up Hardware home" data-testid="link-brand-home">
          <span className="brand-icon"><House size={23} strokeWidth={2.2} /></span>
          <span className="brand-name">Home fix up <b>Hardware</b><small>YOUR NEIGHBOURHOOD FIX-IT COUNTER</small></span>
        </a>
        <nav className="header-links" aria-label="Shop information">
          <a href="#catalog" data-testid="link-shop-supplies">Shop supplies</a>
          <a href="#visit" data-testid="link-find-shop">Find the shop</a>
        </nav>
        <button className="header-cart" onClick={() => setCartOpen(true)} data-testid="button-open-cart">
          <ShoppingBag size={18} /><span>Your basket</span><b data-testid="cart-count">{itemCount}</b>
        </button>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-line" /> THE RIGHT PART. THE RIGHT ADVICE.</div>
          <h1>Small fix.<br /><em>Big relief.</em></h1>
          <p>From a dripping tap to a whole room refresh, find the everyday supplies that get your place back in good shape.</p>
          <a className="hero-cta" href="#catalog" data-testid="link-find-supplies">Find what you need <ArrowDownRight size={17} /></a>
          <div className="trust-strip">
            <span><BadgeCheck size={16} /> Helpful, no-fuss service</span>
            <span><ShoppingBag size={15} /> Order on WhatsApp</span>
          </div>
        </div>
        <div className="hero-art" aria-label="A practical collection of everyday repair tools">
          <div className="hero-stamp"><span>THE</span><b>FIX</b><span>IS IN</span></div>
          <div className="tool-sun" />
          <div className="hero-tool hammer-graphic"><div className="hammer-head" /><div className="hammer-handle" /></div>
          <div className="hero-tool wrench-graphic"><div className="wrench-jaw" /><div className="wrench-stem" /><div className="wrench-end" /></div>
          <div className="screw screw-one" /><div className="screw screw-two" /><div className="screw screw-three" />
          <div className="hero-art-caption">Ready when the tap starts dripping.</div>
        </div>
        <div className="hero-side-note">TOOLS FOR REAL LIFE <span>—</span> NAIROBI</div>
      </section>

      <section className="service-ribbon" aria-label="Shop facts">
        <div className="ribbon-item"><span className="ribbon-symbol"><MapPin size={18} /></span><span><small>COME BY</small><b>Mfangano St, Nairobi</b></span></div>
        <div className="ribbon-item"><span className="ribbon-symbol"><PackageCheck size={18} /></span><span><small>BUSINESS DETAILS</small><b>Mon–Sat, 8 AM–6 PM</b></span></div>
        <a className="ribbon-contact" href="tel:+254707156062" data-testid="link-counter-phone"><span>CALL THE COUNTER</span><b>+254 707 156062</b><ArrowRight size={17} /></a>
      </section>

      <section id="catalog" className="catalog-section">
        <div className="catalog-heading">
          <div>
            <div className="eyebrow"><span className="eyebrow-line" /> BROWSE THE COUNTER</div>
            <h2>Good fixes start <em>here.</em></h2>
            <p className="catalog-subtitle">Browse the shop’s bathroom, kitchen and plumbing catalogue.</p>
          </div>
          <div className="catalog-count" data-testid="catalog-count">{filteredProducts.length.toString().padStart(2, '0')} <span>catalog items</span></div>
        </div>

        <div className="catalog-toolbar">
          <div className="category-list" role="group" aria-label="Filter products by category">
            {categories.map((item) => <button key={item} className={`category-chip ${category === item ? 'selected' : ''}`} onClick={() => setCategory(item)} data-testid={`category-${item.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}>{item}</button>)}
          </div>
          <label className="search-field">
            <Search size={18} />
            <input type="search" placeholder="Search supplies..." value={query} onChange={(event) => setQuery(event.target.value)} data-testid="input-product-search" />
            {query && <button aria-label="Clear search" onClick={() => setQuery('')} data-testid="button-clear-search"><X size={15} /></button>}
          </label>
        </div>
        <div className="catalog-notice" data-testid="catalog-disclaimer"><span className="notice-dot" /><span><b>Prices from the shop’s WhatsApp catalogue.</b> Stock and prices can change; please confirm availability with the shop before ordering.</span></div>

        {filteredProducts.length > 0 ? <div className="product-grid" data-testid="product-grid">
          {filteredProducts.map((product, index) => {
            const quantity = cart[product.id] || 0;
            return <article className="product-card" key={product.id} data-testid={`product-${product.id}`} style={{ animationDelay: `${index * 45}ms` }}>
              <div className={`product-visual visual-${product.icon} ${product.price !== null ? 'has-photo' : ''}`}>
                {product.price !== null
                  ? <img className="catalog-product-photo" src={`${import.meta.env.BASE_URL}catalog-images/${product.id}.webp`} alt={product.name} loading="lazy" decoding="async" />
                  : <ProductMark kind={product.icon} />}
                <span className="visual-number">{String(index + 1).padStart(2, '0')}</span>
              </div>
              <div className="product-meta"><span data-testid={`product-category-${product.id}`}>{product.category}</span></div>
              <h3 data-testid={`product-name-${product.id}`}>{product.name}</h3>
              {product.detail && <p className="product-detail">{product.detail}</p>}
              <div className="product-card-bottom">
                <div className={`product-price ${product.price === null ? 'price-on-request' : ''}`} data-testid={`product-price-${product.id}`}>{product.price === null ? 'Ask for price' : formatPrice(product.price)}</div>
                {product.price === null ? <a className="add-button" href={`https://wa.me/254707156062?text=${encodeURIComponent(`Hello Home fix up Hardware, please share the current price and availability for ${product.name}.`)}`} target="_blank" rel="noreferrer" aria-label={`Ask for the price of ${product.name}`}><MessageCircle size={14} /> Ask</a>
                  : quantity > 0 ? <div className="inline-quantity" aria-label={`${quantity} in basket`}>
                  <button aria-label={`Decrease ${product.name} quantity`} onClick={() => updateCart(product.id, -1)} data-testid={`button-decrease-${product.id}`}><Minus size={14} /></button>
                  <b data-testid={`quantity-${product.id}`}>{quantity}</b>
                  <button aria-label={`Increase ${product.name} quantity`} onClick={() => updateCart(product.id, 1)} data-testid={`button-increase-${product.id}`}><Plus size={14} /></button>
                </div> : <button className="add-button" onClick={() => updateCart(product.id, 1)} data-testid={`button-add-${product.id}`}><Plus size={16} /> Add</button>}
              </div>
            </article>;
          })}
        </div> : <div className="empty-results" data-testid="empty-search"><Search size={23} /><b>No supplies found</b><span>Try another search or browse all items.</span><button onClick={() => { setQuery(''); setCategory('All items'); }} data-testid="button-show-all-items">Show all items</button></div>}
      </section>

      <section className="counter-note">
        <span className="note-icon"><Hammer size={21} /></span>
        <div><small>NOT SURE WHAT YOU NEED?</small><h3>Tell us what you're fixing.</h3><p>Our counter team can help you work out the right part before you make the trip.</p></div>
        <a href="https://wa.me/254707156062?text=Hello%20Home%20fix%20up%20Hardware%2C%20I%20need%20help%20finding%20the%20right%20item." target="_blank" rel="noreferrer" data-testid="link-whatsapp-help">Ask us on WhatsApp <ArrowRight size={16} /></a>
      </section>

      <footer id="visit" className="site-footer">
        <div className="footer-brand"><span className="brand-icon"><House size={20} /></span><div><b>Home fix up Hardware</b><small>A good place to start your fix.</small></div></div>
        <div className="footer-details"><span data-testid="store-address"><MapPin size={15} /> Mfangano St, Nairobi, Kenya</span><a href="tel:+254707156062" data-testid="link-footer-phone">+254 707 156062</a><span data-testid="store-hours">Business details: Mon–Sat 8:00 AM–6:00 PM · Sunday closed</span></div>
        <div className="footer-end">Practical supplies. Friendly counter.<span>Check stock and current prices with us.</span></div>
      </footer>

      {itemCount > 0 && <button className="mobile-cart-bar" onClick={() => setCartOpen(true)} data-testid="button-mobile-cart"><span><ShoppingBag size={17} /> {itemCount} {itemCount === 1 ? 'item' : 'items'}</span><b>View basket <ArrowRight size={16} /></b><strong>{formatPrice(cartTotal)}</strong></button>}
      {cartOpen && <div className="cart-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setCartOpen(false); }} data-testid="cart-overlay">
        <aside className="cart-drawer" aria-label="Your basket" aria-modal="true" role="dialog" data-testid="cart-drawer">
          <div className="drawer-heading"><div><span className="eyebrow">YOUR PICKED SUPPLIES</span><h2>Your basket <span>({itemCount})</span></h2></div><button className="drawer-close" onClick={() => setCartOpen(false)} aria-label="Close basket" data-testid="button-close-cart"><X size={20} /></button></div>
          {cartProducts.length ? <>
            <div className="drawer-items">{cartProducts.map((product) => <div className="drawer-item" key={product.id} data-testid={`cart-item-${product.id}`}>
              <div className={`drawer-item-icon visual-${product.icon}`}><ProductMark kind={product.icon} /></div>
              <div className="drawer-item-info"><b>{product.name}</b><span>{formatPrice(product.price)} / {product.unit}</span><div className="drawer-controls"><button onClick={() => updateCart(product.id, -1)} aria-label={`Decrease ${product.name}`} data-testid={`cart-decrease-${product.id}`}><Minus size={13} /></button><span data-testid={`cart-quantity-${product.id}`}>{cart[product.id]}</span><button onClick={() => updateCart(product.id, 1)} aria-label={`Increase ${product.name}`} data-testid={`cart-increase-${product.id}`}><Plus size={13} /></button><button className="remove-item" onClick={() => removeFromCart(product.id)} aria-label={`Remove ${product.name}`} data-testid={`button-remove-${product.id}`}><Trash2 size={14} /> Remove</button></div></div>
              <b className="drawer-line-total">{formatPrice(product.price * cart[product.id])}</b>
            </div>)}</div>
            <div className="drawer-summary"><div><span>Subtotal</span><b data-testid="cart-subtotal">{formatPrice(cartTotal)}</b></div><p>We’ll confirm availability and current prices with you on WhatsApp. No payment is taken here.</p><a className="checkout-button" href={whatsappUrl} target="_blank" rel="noreferrer" data-testid="button-whatsapp-checkout">Continue on WhatsApp <ArrowRight size={17} /></a><button className="keep-shopping" onClick={() => setCartOpen(false)} data-testid="button-keep-shopping">Keep browsing</button></div>
          </> : <div className="empty-basket"><span><ShoppingBag size={24} /></span><h3>Your basket is waiting.</h3><p>Add a few supplies and we'll put together your WhatsApp order.</p><button onClick={() => setCartOpen(false)} data-testid="button-browse-supplies">Browse supplies</button></div>}
        </aside>
      </div>}
    </main>
  );
}

function Router() {
  return (
    // Keep a shared shell (sidebar, navbar) outside the boundary so it
    // survives a page crash.
    <RoutedErrorBoundary>
      <Switch>
        <Route path="/" component={Home} />
        <Route component={NotFound} />
      </Switch>
    </RoutedErrorBoundary>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
