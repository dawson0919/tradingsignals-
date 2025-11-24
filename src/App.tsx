import { useState, useEffect } from 'react';
import { TrendingUp, Plus, LogOut, Coins, Gift } from 'lucide-react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { AuthModal } from './components/AuthModal';
import { CreatePostModal } from './components/CreatePostModal';
import { PostCard } from './components/PostCard';
import { PostDetailModal } from './components/PostDetailModal';
import { DailyRewardModal } from './components/DailyRewardModal';
import { CategorySidebar } from './components/CategorySidebar';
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
  const [showAuthModal, setShowAuthModal] = useState(false);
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

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-gray-50">
        <div className="container mx-auto px-4 py-16">
          <div className="max-w-4xl mx-auto text-center">
            <div className="mb-8">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-blue-600 to-blue-700 rounded-2xl mb-6 shadow-lg">
                <TrendingUp className="w-12 h-12 text-white" />
              </div>
              <h1 className="text-5xl font-bold text-gray-900 mb-4">
                海外期貨討論區
              </h1>
              <p className="text-xl text-gray-600 mb-8">
                專業的海外期貨交流平台，與資深交易者共同探討市場趨勢
              </p>
            </div>

            <div className="bg-white rounded-2xl shadow-xl p-12 mb-8">
              <h2 className="text-3xl font-bold text-gray-900 mb-4">
                會員專屬內容
              </h2>
              <p className="text-gray-600 mb-8">
                登入後即可瀏覽版主專業分析、市場討論、投票調查等豐富內容
              </p>
              <button
                onClick={() => setShowAuthModal(true)}
                className="px-8 py-4 bg-blue-600 text-white rounded-xl font-semibold text-lg hover:bg-blue-700 transition-all transform hover:scale-105 shadow-lg"
              >
                立即登入 / 註冊
              </button>
            </div>

            <div className="grid md:grid-cols-3 gap-6 text-left">
              <div className="bg-white rounded-xl p-6 shadow-md">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
                  <TrendingUp className="w-6 h-6 text-blue-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">分類討論區</h3>
                <p className="text-gray-600">量化交易、期貨、加密貨幣等專業領域</p>
              </div>
              <div className="bg-white rounded-xl p-6 shadow-md">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
                  <Plus className="w-6 h-6 text-green-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">付費訂閱文章</h3>
                <p className="text-gray-600">高品質付費內容，支持創作者</p>
              </div>
              <div className="bg-white rounded-xl p-6 shadow-md">
                <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mb-4">
                  <Gift className="w-6 h-6 text-orange-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">每日登入獎勵</h3>
                <p className="text-gray-600">每日登入獲得 50 點數</p>
              </div>
            </div>
          </div>
        </div>

        {showAuthModal && <AuthModal onClose={() => setShowAuthModal(false)} />}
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

function App() {
  return (
    <AuthProvider>
      <ForumContent />
    </AuthProvider>
  );
}

export default App;
