import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { TrendingUp, Plus, LogOut, Coins, Gift, BarChart3 } from 'lucide-react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { AuthModal } from './components/AuthModal';
import { CreatePostModal } from './components/CreatePostModal';
import { PostCard } from './components/PostCard';
import { PostDetailModal } from './components/PostDetailModal';
import { DailyRewardModal } from './components/DailyRewardModal';
import { CategorySidebar } from './components/CategorySidebar';
import { TradingLayout } from './components/trading/Layout';
import { SignalsDashboard } from './pages/SignalsDashboard';
import { StrategyDetail } from './pages/StrategyDetail';
import { AdminStrategies } from './pages/admin/AdminStrategies';
import { AdminProducts } from './pages/admin/AdminProducts';
import { AdminUsers } from './pages/admin/AdminUsers';
import { supabase } from './lib/supabase';

interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
}

interface Post {
  id: string;
  title: string;
  content: string;
  image_url: string | null;
  is_pinned: boolean;
  is_free: boolean;
  points_required: number;
  user_id: string;
  created_at: string;
  profiles: {
    display_name: string;
    avatar_url: string | null;
    is_admin: boolean;
  };
  categories?: {
    name: string;
    slug: string;
  };
  comments_count?: number;
  is_subscribed?: boolean;
}

function ForumContent() {
  const { user, profile, signOut, loading, canClaimDailyReward } = useAuth();
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [showDailyReward, setShowDailyReward] = useState(false);
  const [posts, setPosts] = useState<Post[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [loadingPosts, setLoadingPosts] = useState(true);

  useEffect(() => {
    if (!loading && user) {
      loadCategories();
      loadPosts();
    }
  }, [user, loading, selectedCategory]);

  const loadCategories = async () => {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('order');

    if (!error && data) {
      setCategories(data);
    }
  };

  const loadPosts = async () => {
    setLoadingPosts(true);
    try {
      let query = supabase
        .from('posts')
        .select(`
          *,
          profiles (display_name, avatar_url, is_admin),
          categories (name, slug)
        `)
        .order('is_pinned', { ascending: false })
        .order('created_at', { ascending: false });

      if (selectedCategory) {
        query = query.eq('category_id', selectedCategory);
      }

      const { data: postsData, error } = await query;

      if (error) throw error;

      const postsWithDetails = await Promise.all(
        (postsData || []).map(async (post) => {
          const { count } = await supabase
            .from('comments')
            .select('*', { count: 'exact', head: true })
            .eq('post_id', post.id);

          let isSubscribed = false;
          if (user && !post.is_free && post.user_id !== user.id) {
            const { data: subData } = await supabase
              .from('subscriptions')
              .select('id')
              .eq('user_id', user.id)
              .eq('post_id', post.id)
              .maybeSingle();

            isSubscribed = !!subData;
          } else if (post.is_free || post.user_id === user?.id) {
            isSubscribed = true;
          }

          return {
            ...post,
            comments_count: count || 0,
            is_subscribed: isSubscribed,
          };
        })
      );

      setPosts(postsWithDetails as any);
    } catch (error) {
      console.error('Error loading posts:', error);
    } finally {
      setLoadingPosts(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">載入中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm sticky top-0 z-40 border-b border-gray-200">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">海外期貨討論區</h1>
                <p className="text-sm text-gray-600">專業交易者社群</p>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <button
                onClick={() => setShowDailyReward(true)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-semibold transition-all ${
                  canClaimDailyReward
                    ? 'bg-gradient-to-r from-orange-600 to-orange-500 text-white hover:from-orange-700 hover:to-orange-600 animate-pulse'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {canClaimDailyReward ? (
                  <Gift className="w-5 h-5" />
                ) : (
                  <Coins className="w-5 h-5" />
                )}
                <span className="hidden sm:inline">{profile?.points || 0} 點數</span>
              </button>

              <button
                onClick={() => setShowCreatePost(true)}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
              >
                <Plus className="w-5 h-5" />
                <span className="hidden sm:inline">發表文章</span>
              </button>

              <div className="flex items-center space-x-3 border-l border-gray-300 pl-4">
                <div>
                  <p className="text-sm font-semibold text-gray-900">{profile?.display_name}</p>
                  {profile?.is_admin && (
                    <p className="text-xs text-blue-600">版主</p>
                  )}
                </div>
                <button
                  onClick={handleSignOut}
                  className="p-2 text-gray-600 hover:text-gray-900 transition-colors"
                  title="登出"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="flex gap-8">
          <aside className="hidden lg:block w-80 flex-shrink-0">
            <CategorySidebar
              categories={categories}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
            />
          </aside>

          <div className="flex-1 max-w-3xl">
            <div className="lg:hidden mb-6">
              <select
                value={selectedCategory || ''}
                onChange={(e) => setSelectedCategory(e.target.value || null)}
                className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              >
                <option value="">全部文章</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-6">
              {loadingPosts ? (
                <div className="text-center py-12">
                  <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                  <p className="text-gray-600">載入文章中...</p>
                </div>
              ) : posts.length === 0 ? (
                <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                  <TrendingUp className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">尚無文章</h3>
                  <p className="text-gray-600 mb-6">成為第一個發文的人！</p>
                  <button
                    onClick={() => setShowCreatePost(true)}
                    className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
                  >
                    發表第一篇文章
                  </button>
                </div>
              ) : (
                posts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    onDelete={loadPosts}
                    onComment={() => setSelectedPost(post)}
                  />
                ))
              )}
            </div>
          </div>
        </div>
      </main>

      {showCreatePost && (
        <CreatePostModal
          onClose={() => setShowCreatePost(false)}
          onSuccess={loadPosts}
          categoryId={selectedCategory || undefined}
        />
      )}

      {showDailyReward && (
        <DailyRewardModal
          onClose={() => setShowDailyReward(false)}
        />
      )}

      {selectedPost && (
        <PostDetailModal
          post={selectedPost}
          onClose={() => setSelectedPost(null)}
          onSubscribe={loadPosts}
        />
      )}
    </div>
  );
}

function LandingPage() {
  const [showAuthModal, setShowAuthModal] = useState(false);

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* Hero */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600/20 via-transparent to-cyan-500/10" />
        <div className="max-w-6xl mx-auto px-4 py-20 relative">
          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-blue-500 to-cyan-400 rounded-2xl mb-8 shadow-lg shadow-blue-500/25">
              <BarChart3 className="w-9 h-9 text-white" />
            </div>
            <h1 className="text-5xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-white via-blue-100 to-cyan-200 bg-clip-text text-transparent">
              量化交易訊號平台
            </h1>
            <p className="text-xl text-gray-400 mb-10 leading-relaxed">
              專業的量化交易策略訊號服務，即時 BTC / ETH 交易訊號，
              <br className="hidden md:block" />
              完整回測報告，助你做出更明智的交易決策
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                onClick={() => setShowAuthModal(true)}
                className="px-8 py-4 bg-blue-600 text-white rounded-xl font-semibold text-lg hover:bg-blue-500 transition-all shadow-lg shadow-blue-600/25 hover:shadow-blue-600/40"
              >
                立即開始
              </button>
              <a
                href="#features"
                className="px-8 py-4 bg-gray-800 text-gray-300 rounded-xl font-semibold text-lg hover:bg-gray-700 transition-colors border border-gray-700"
              >
                了解更多
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Features */}
      <div id="features" className="max-w-6xl mx-auto px-4 py-20">
        <h2 className="text-3xl font-bold text-center mb-12">平台特色</h2>
        <div className="grid md:grid-cols-3 gap-8">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8">
            <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center mb-4">
              <BarChart3 className="w-6 h-6 text-blue-400" />
            </div>
            <h3 className="text-xl font-semibold mb-3">多策略訊號</h3>
            <p className="text-gray-400 leading-relaxed">
              包含 MA 均線、RSI、MACD、機器學習等多種交易策略，每個策略均有完整的回測數據支撐
            </p>
          </div>
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8">
            <div className="w-12 h-12 bg-emerald-500/20 rounded-xl flex items-center justify-center mb-4">
              <TrendingUp className="w-6 h-6 text-emerald-400" />
            </div>
            <h3 className="text-xl font-semibold mb-3">完整回測報告</h3>
            <p className="text-gray-400 leading-relaxed">
              每個策略提供 Sharpe Ratio、MDD、勝率、權益曲線等完整績效指標，透明公開
            </p>
          </div>
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8">
            <div className="w-12 h-12 bg-amber-500/20 rounded-xl flex items-center justify-center mb-4">
              <Gift className="w-6 h-6 text-amber-400" />
            </div>
            <h3 className="text-xl font-semibold mb-3">分級服務</h3>
            <p className="text-gray-400 leading-relaxed">
              基礎策略免費使用，進階策略提供更精準的 ML 模型預測與複合策略訊號
            </p>
          </div>
        </div>
      </div>

      {/* CTA */}
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <div className="bg-gradient-to-r from-blue-600/20 to-cyan-600/20 border border-blue-500/30 rounded-2xl p-12">
          <h2 className="text-3xl font-bold mb-4">開始你的量化交易之旅</h2>
          <p className="text-gray-400 mb-8">註冊即可免費使用基礎策略訊號</p>
          <button
            onClick={() => setShowAuthModal(true)}
            className="px-8 py-4 bg-blue-600 text-white rounded-xl font-semibold text-lg hover:bg-blue-500 transition-all shadow-lg"
          >
            免費註冊
          </button>
        </div>
      </div>

      {showAuthModal && <AuthModal onClose={() => setShowAuthModal(false)} />}
    </div>
  );
}

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-400">載入中...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <Routes>
        <Route path="*" element={<LandingPage />} />
      </Routes>
    );
  }

  return (
    <Routes>
      {/* Trading Signal Pages */}
      <Route element={<TradingLayout />}>
        <Route path="/signals" element={<SignalsDashboard />} />
        <Route path="/strategy/:id" element={<StrategyDetail />} />
        <Route path="/admin/strategies" element={<AdminStrategies />} />
        <Route path="/admin/products" element={<AdminProducts />} />
        <Route path="/admin/users" element={<AdminUsers />} />
      </Route>

      {/* Forum */}
      <Route path="/forum" element={<ForumContent />} />

      {/* Default redirect */}
      <Route path="/" element={<Navigate to="/signals" replace />} />
      <Route path="*" element={<Navigate to="/signals" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
