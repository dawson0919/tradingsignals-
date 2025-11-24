import { useState } from 'react';
import { MessageCircle, Pin, Trash2, Lock } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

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

interface PostCardProps {
  post: Post;
  onDelete?: () => void;
  onComment: () => void;
}

export function PostCard({ post, onDelete, onComment }: PostCardProps) {
  const { profile } = useAuth();
  const [deleting, setDeleting] = useState(false);

  const isOwner = profile?.id === post.user_id;
  const isAdmin = profile?.is_admin;
  const canDelete = isOwner || isAdmin;

  const handleDelete = async () => {
    if (!confirm('確定要刪除這篇文章嗎？')) return;

    setDeleting(true);
    try {
      const { error } = await supabase
        .from('posts')
        .delete()
        .eq('id', post.id);

      if (error) throw error;
      onDelete?.();
    } catch (error) {
      console.error('Error deleting post:', error);
      alert('刪除失敗，請重試');
    } finally {
      setDeleting(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins} 分鐘前`;
    if (diffHours < 24) return `${diffHours} 小時前`;
    if (diffDays < 7) return `${diffDays} 天前`;
    return date.toLocaleDateString('zh-TW');
  };

  return (
    <div className={`bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow ${post.is_pinned ? 'border-2 border-blue-500' : 'border border-gray-200'}`}>
      <div className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-semibold text-lg">
              {post.profiles.display_name.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-semibold text-gray-900">{post.profiles.display_name}</h3>
                {post.profiles.is_admin && (
                  <span className="bg-blue-100 text-blue-700 text-xs px-2 py-1 rounded-full font-medium">
                    版主
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-500">{formatDate(post.created_at)}</p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {post.is_pinned && (
              <Pin className="w-5 h-5 text-blue-600 fill-current" />
            )}
            {canDelete && (
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="text-gray-400 hover:text-red-600 transition-colors disabled:opacity-50"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center space-x-2 mb-3">
          <h2 className="text-xl font-bold text-gray-900">{post.title}</h2>
          {!post.is_free && (
            <span className="inline-flex items-center space-x-1 bg-orange-100 text-orange-700 text-xs px-2 py-1 rounded-full font-medium">
              <Lock className="w-3 h-3" />
              <span>{post.points_required} 點數</span>
            </span>
          )}
        </div>

        {post.categories && (
          <span className="inline-block bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded-full mb-3">
            {post.categories.name}
          </span>
        )}

        {(post.is_free || post.is_subscribed || isOwner) ? (
          <>
            <p className="text-gray-700 whitespace-pre-wrap mb-4">{post.content}</p>
            {post.image_url && (
              <img
                src={post.image_url}
                alt="Post image"
                className="w-full rounded-lg mb-4 max-h-96 object-cover"
              />
            )}
          </>
        ) : (
          <div className="bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
            <Lock className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-600 mb-2">此為付費內容</p>
            <p className="text-sm text-gray-500">點擊查看完整內容並訂閱</p>
          </div>
        )}

        <div className="flex items-center space-x-4 pt-4 border-t border-gray-100">
          <button
            onClick={onComment}
            className="flex items-center space-x-2 text-gray-600 hover:text-blue-600 transition-colors"
          >
            <MessageCircle className="w-5 h-5" />
            <span className="text-sm font-medium">
              {post.comments_count || 0} 則留言
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
