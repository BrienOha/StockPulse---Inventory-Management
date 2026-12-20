import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { inventoryApi } from './api/inventoryApi.js';
import { HeroSection } from './components/HeroSection.jsx';
import { SummaryCards } from './components/SummaryCards.jsx';
import { ProductTable } from './components/ProductTable.jsx';
import { ProductModal } from './components/ProductModal.jsx';
import { TransactionModal } from './components/TransactionModal.jsx';
import { TransactionHistory } from './components/TransactionHistory.jsx';

export default function App() {
  const [activeTab, setActiveTab] = useState('products');
  const [tabDirection, setTabDirection] = useState('none');
  const [sliderStyle, setSliderStyle] = useState({ width: 0, x: 0, ready: false });
  const [health, setHealth] = useState({ ok: false, checked: false });

  const [products, setProducts] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [summary, setSummary] = useState(null);
  const [transactions, setTransactions] = useState([]);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [txTypeFilter, setTxTypeFilter] = useState('');

  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadingTx, setLoadingTx] = useState(true);
  const [errorBanner, setErrorBanner] = useState('');
  const [successBanner, setSuccessBanner] = useState('');

  const [productModalState, setProductModalState] = useState(null);
  const [txModalState, setTxModalState] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const dotGridRef = useRef(null);
  const progressBarRef = useRef(null);
  const workspaceRef = useRef(null);
  const productsTabRef = useRef(null);
  const transactionsTabRef = useRef(null);

  const handleTabChange = useCallback(
    (nextTab) => {
      if (nextTab === activeTab) return;
      setTabDirection(nextTab === 'transactions' ? 'forward' : 'backward');
      setActiveTab(nextTab);
    },
    [activeTab]
  );

  useLayoutEffect(() => {
    const syncSlider = () => {
      const targetBtn = activeTab === 'products' ? productsTabRef.current : transactionsTabRef.current;
      if (!targetBtn) return;
      setSliderStyle({
        width: targetBtn.offsetWidth,
        x: targetBtn.offsetLeft,
        ready: true,
      });
    };

    syncSlider();
    window.addEventListener('resize', syncSlider);
    return () => window.removeEventListener('resize', syncSlider);
  }, [activeTab, products.length, transactions.length]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const updateScrollEffects = () => {
      const bar = progressBarRef.current;
      if (bar) {
        const doc = document.documentElement;
        const maxScroll = doc.scrollHeight - window.innerHeight;
        const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
        bar.style.transform = `scaleX(${ratio})`;
      }

      const grid = dotGridRef.current;
      if (grid && !prefersReduced) {
        const shift = (window.scrollY * 0.14) % 40;
        grid.style.transform = `translate3d(0, ${-shift.toFixed(1)}px, 0)`;
      }
    };

    updateScrollEffects();
    window.addEventListener('scroll', updateScrollEffects, { passive: true });
    window.addEventListener('resize', updateScrollEffects, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateScrollEffects);
      window.removeEventListener('resize', updateScrollEffects);
    };
  }, []);

  const loadHealth = useCallback(async () => {
    try {
      await inventoryApi.getHealth();
      setHealth({ ok: true, checked: true });
    } catch {
      setHealth({ ok: false, checked: true });
    }
  }, []);

  const loadProducts = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const data = await inventoryApi.getProducts({
        search,
        category,
        lowStock: lowStockOnly,
      });
      setProducts(data.products);
      setSummary(data.summary);

      if (!search && !category && !lowStockOnly) {
        setAllProducts(data.products);
      } else {
        const unfiltered = await inventoryApi.getProducts();
        setAllProducts(unfiltered.products);
      }
      setErrorBanner('');
    } catch (err) {
      setErrorBanner(err.message);
    } finally {
      setLoadingProducts(false);
    }
  }, [search, category, lowStockOnly]);

  const loadTransactions = useCallback(async () => {
    setLoadingTx(true);
    try {
      const data = await inventoryApi.getTransactions({ type: txTypeFilter });
      setTransactions(data.transactions);
    } catch (err) {
      setErrorBanner(err.message);
    } finally {
      setLoadingTx(false);
    }
  }, [txTypeFilter]);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  function showSuccess(message) {
    setSuccessBanner(message);
    setErrorBanner('');
  }

  function scrollToWorkspace() {
    workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function handleSaveProduct(payload) {
    if (productModalState?.product) {
      await inventoryApi.updateProduct(productModalState.product.id, payload);
      showSuccess(`Updated product "${payload.name}" (${payload.sku}).`);
    } else {
      await inventoryApi.createProduct(payload);
      showSuccess(`Created product "${payload.name}" (${payload.sku}).`);
    }
    await loadProducts();
  }

  async function handleDeleteProduct(id, confirmed) {
    if (!confirmed) {
      setConfirmDeleteId(id);
      return;
    }
    try {
      const res = await inventoryApi.deleteProduct(id);
      setConfirmDeleteId(null);
      showSuccess(`Deleted product "${res.deleted.name}" (${res.deleted.sku}).`);
      await Promise.all([loadProducts(), loadTransactions()]);
    } catch (err) {
      setErrorBanner(err.message);
    }
  }

  async function handleRecordTransaction(payload) {
    const res = await inventoryApi.recordTransaction(payload);
    showSuccess(
      `Recorded STOCK ${payload.type} of ${payload.quantity} unit(s) for ${res.product.name}. New stock: ${res.product.quantity}.`
    );
    await Promise.all([loadProducts(), loadTransactions()]);
  }

  const categories = summary?.categories || [];
  const hasActiveFilters = Boolean(search || category || lowStockOnly);

  return (
    <>
      <div className="dot-grid-canvas" aria-hidden="true">
        <div className="dot-grid-layer" ref={dotGridRef} />
      </div>

      <div className="scroll-progress-track" aria-hidden="true">
        <div className="scroll-progress-bar" ref={progressBarRef} />
      </div>

      <header className="top-bar">
        <div className="top-bar-inner">
          <div className="brand-group">
            <div className="brand-mark" aria-hidden="true">
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
                <path d="m3.3 7 8.7 5 8.7-5" />
                <path d="M12 22V12" />
              </svg>
            </div>
            <div className="brand-block">
              <h1>StockPulse</h1>
            </div>
          </div>
        </div>
      </header>

      <main className="app-shell">
        {errorBanner && (
          <div className="banner banner-error" role="alert">
            <span className="banner-content">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <span>{errorBanner}</span>
            </span>
            <button type="button" className="banner-close" onClick={() => setErrorBanner('')} aria-label="Dismiss error">
              ×
            </button>
          </div>
        )}

        {successBanner && (
          <div className="banner banner-success" role="status">
            <span className="banner-content">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
              <span>{successBanner}</span>
            </span>
            <button
              type="button"
              className="banner-close"
              onClick={() => setSuccessBanner('')}
              aria-label="Dismiss notification"
            >
              ×
            </button>
          </div>
        )}

        {/* Hero Showcase */}
        <HeroSection
          summary={summary}
          health={health}
          hasProducts={allProducts.length > 0}
          onAddProduct={() => setProductModalState({ product: null })}
          onRecordMovement={() => setTxModalState({ product: null, type: 'IN' })}
          onExploreWorkspace={scrollToWorkspace}
        />

        {/* KPI Bento Strip */}
        <SummaryCards
          summary={summary}
          lowStockOnly={lowStockOnly}
          onToggleLowStock={() => {
            handleTabChange('products');
            setLowStockOnly((prev) => !prev);
            scrollToWorkspace();
          }}
        />

        {/* Workspace Switcher & Result Summary */}
        <div id="inventory-workspace" ref={workspaceRef} className="workspace-nav">
          <nav className="segmented-control" aria-label="Inventory sections">
            <span
              className={`segment-slider ${sliderStyle.ready ? 'ready' : ''}`}
              style={{
                width: `${sliderStyle.width}px`,
                transform: `translateX(${sliderStyle.x}px)`,
              }}
              aria-hidden="true"
            />
            <button
              ref={productsTabRef}
              type="button"
              className={`segment-btn ${activeTab === 'products' ? 'active' : ''}`}
              onClick={() => handleTabChange('products')}
            >
              <span>Products Inventory</span>
              <span className="count-pill">{products.length}</span>
            </button>
            <button
              ref={transactionsTabRef}
              type="button"
              className={`segment-btn ${activeTab === 'transactions' ? 'active' : ''}`}
              onClick={() => handleTabChange('transactions')}
            >
              <span>Stock Transaction History</span>
              <span className="count-pill">{transactions.length}</span>
            </button>
          </nav>

          <div className="result-summary">
            {activeTab === 'products'
              ? `Showing ${products.length} of ${allProducts.length} product${allProducts.length === 1 ? '' : 's'}`
              : `Showing ${transactions.length} stock movement${transactions.length === 1 ? '' : 's'}`}
          </div>
        </div>

        {/* Structured Bento Data Panel */}
        <div className="panel-stage">
        {activeTab === 'products' ? (
          <section
            key="products-panel"
            className={`panel ${tabDirection === 'backward' ? 'panel-enter-left' : ''}`}
            aria-label="Products inventory"
          >
            <div className="panel-toolbar">
              <div className="toolbar-filters">
                <div className="search-wrap">
                  <span className="search-icon" aria-hidden="true">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="11" cy="11" r="8" />
                      <path d="m21 21-4.3-4.3" />
                    </svg>
                  </span>
                  <input
                    type="search"
                    className="input search-input"
                    placeholder="Search by SKU, name, or category…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    aria-label="Search products"
                  />
                </div>
                <select
                  className="select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  aria-label="Filter by category"
                >
                  <option value="">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={lowStockOnly}
                    onChange={(e) => setLowStockOnly(e.target.checked)}
                  />
                  Low / Out of Stock Only
                </label>
              </div>
              {hasActiveFilters && (
                <div className="toolbar-right">
                  <button
                    type="button"
                    className="btn btn-sm btn-pill btn-secondary"
                    onClick={() => {
                      setSearch('');
                      setCategory('');
                      setLowStockOnly(false);
                    }}
                  >
                    Clear Filters
                  </button>
                </div>
              )}
            </div>

            <ProductTable
              products={products}
              loading={loadingProducts}
              onQuickTransaction={(product, type) => setTxModalState({ product, type })}
              onEdit={(product) => setProductModalState({ product })}
              onDelete={handleDeleteProduct}
              confirmDeleteId={confirmDeleteId}
              onCancelDelete={() => setConfirmDeleteId(null)}
            />
          </section>
        ) : (
          <section
            key="transactions-panel"
            className={`panel ${tabDirection === 'forward' ? 'panel-enter-right' : ''}`}
            aria-label="Stock transaction history"
          >
            <div className="panel-toolbar">
              <div className="toolbar-filters">
                <select
                  className="select"
                  value={txTypeFilter}
                  onChange={(e) => setTxTypeFilter(e.target.value)}
                  aria-label="Filter transactions by type"
                >
                  <option value="">All Movement Types</option>
                  <option value="IN">Stock-In Only</option>
                  <option value="OUT">Stock-Out Only</option>
                </select>
              </div>
              <div className="toolbar-right">
                <button
                  type="button"
                  className="btn btn-sm btn-pill btn-secondary"
                  onClick={loadTransactions}
                >
                  Refresh Log
                </button>
              </div>
            </div>

            <TransactionHistory transactions={transactions} loading={loadingTx} />
          </section>
        )}
        </div>
      </main>

      {productModalState && (
        <ProductModal
          product={productModalState.product}
          onClose={() => setProductModalState(null)}
          onSave={handleSaveProduct}
        />
      )}

      {txModalState && (
        <TransactionModal
          products={allProducts}
          initialProduct={txModalState.product}
          initialType={txModalState.type}
          onClose={() => setTxModalState(null)}
          onSubmit={handleRecordTransaction}
        />
      )}
    </>
  );
}
