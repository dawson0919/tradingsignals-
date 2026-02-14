import { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, X, Check, AlertCircle } from 'lucide-react';
import {
  fetchAllProducts,
  createProduct,
  updateProduct,
  deleteProduct as deleteProductApi,
} from '../../lib/tradingService';
import type { Product } from '../../types/trading';

export function AdminProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProducts = async () => {
    try {
      const data = await fetchAllProducts();
      setProducts(data);
    } catch (err) {
      console.error('Error loading products:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadProducts(); }, []);

  const handleDelete = async (id: string) => {
    if (!confirm('確定要刪除此商品？相關的回測結果和訊號也會一併刪除。')) return;
    try {
      await deleteProductApi(id);
      setProducts(products.filter((p) => p.id !== id));
    } catch (err) {
      console.error('Error deleting product:', err);
      alert('刪除失敗');
    }
  };

  const toggleActive = async (id: string) => {
    const product = products.find((p) => p.id === id);
    if (!product) return;
    try {
      await updateProduct(id, { is_active: !product.is_active });
      setProducts(products.map((p) => (p.id === id ? { ...p, is_active: !p.is_active } : p)));
    } catch (err) {
      console.error('Error toggling product:', err);
    }
  };

  const handleSave = async (data: { symbol: string; name: string; product_type: string }) => {
    try {
      if (editingId) {
        await updateProduct(editingId, data);
      } else {
        await createProduct(data);
      }
      setShowAddModal(false);
      setEditingId(null);
      await loadProducts();
    } catch (err) {
      console.error('Error saving product:', err);
      alert('儲存失敗');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">商品管理</h1>
          <p className="text-gray-500 text-sm mt-1">管理可交易的商品列表</p>
        </div>
        <button onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-500 transition-colors">
          <Plus className="w-4 h-4" /> 新增商品
        </button>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {products.map((product) => (
          <div key={product.id} className="bg-gray-900 border border-gray-800 rounded-xl p-5 hover:border-gray-700 transition-colors">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="text-lg font-semibold text-white">{product.symbol}</h3>
                <p className="text-sm text-gray-500">{product.name}</p>
              </div>
              {product.is_active ? (
                <span className="flex items-center gap-1 text-emerald-400 text-xs bg-emerald-500/10 px-2 py-1 rounded"><Check className="w-3 h-3" /> 啟用</span>
              ) : (
                <span className="flex items-center gap-1 text-gray-500 text-xs bg-gray-800 px-2 py-1 rounded"><AlertCircle className="w-3 h-3" /> 停用</span>
              )}
            </div>
            <div className="text-xs text-gray-600 mb-4">類型: <span className="text-gray-400">{product.product_type}</span></div>
            <div className="flex items-center gap-2">
              <button onClick={() => toggleActive(product.id)}
                className={`flex-1 py-2 rounded-lg text-xs font-medium transition-colors ${product.is_active ? 'bg-gray-800 text-gray-400 hover:bg-gray-700' : 'bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600/30'}`}>
                {product.is_active ? '停用' : '啟用'}
              </button>
              <button onClick={() => setEditingId(product.id)} className="p-2 text-gray-500 hover:text-yellow-400 hover:bg-yellow-500/10 rounded-lg transition-colors"><Pencil className="w-4 h-4" /></button>
              <button onClick={() => handleDelete(product.id)} className="p-2 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"><Trash2 className="w-4 h-4" /></button>
            </div>
          </div>
        ))}
        {products.length === 0 && (
          <div className="col-span-3 bg-gray-900 border border-gray-800 rounded-xl p-12 text-center">
            <p className="text-gray-600">尚無商品資料</p>
          </div>
        )}
      </div>

      {(showAddModal || editingId) && (
        <ProductModal
          product={editingId ? products.find((p) => p.id === editingId) : undefined}
          onClose={() => { setShowAddModal(false); setEditingId(null); }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}

function ProductModal({
  product,
  onClose,
  onSave,
}: {
  product?: Product;
  onClose: () => void;
  onSave: (data: { symbol: string; name: string; product_type: string }) => void;
}) {
  const [symbol, setSymbol] = useState(product?.symbol || '');
  const [name, setName] = useState(product?.name || '');
  const [productType, setProductType] = useState(product?.product_type || 'crypto');

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 border border-gray-700 rounded-xl w-full max-w-md">
        <div className="flex items-center justify-between p-5 border-b border-gray-800">
          <h3 className="text-lg font-semibold text-white">{product ? '編輯商品' : '新增商品'}</h3>
          <button onClick={onClose} className="p-1 text-gray-500 hover:text-gray-300"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">商品代碼</label>
            <input type="text" value={symbol} onChange={(e) => setSymbol(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-gray-200 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              placeholder="例如：SOL/USDT" />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">商品名稱</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-gray-200 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              placeholder="例如：Solana" />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">商品類型</label>
            <select value={productType} onChange={(e) => setProductType(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-gray-200 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none">
              <option value="crypto">加密貨幣</option>
              <option value="futures">期貨</option>
              <option value="forex">外匯</option>
              <option value="stock">股票</option>
            </select>
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 p-5 border-t border-gray-800">
          <button onClick={onClose} className="px-4 py-2 text-gray-400 text-sm hover:text-gray-200 transition-colors">取消</button>
          <button onClick={() => onSave({ symbol, name, product_type: productType })} disabled={!symbol.trim() || !name.trim()}
            className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
            {product ? '儲存' : '新增'}
          </button>
        </div>
      </div>
    </div>
  );
}
