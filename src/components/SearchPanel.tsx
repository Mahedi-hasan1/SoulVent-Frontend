"use client";
import React from "react";
import { useRouter } from "next/navigation";
import { API_BASE, followUser } from "../lib/api";

type UserItem = { 
  id?: string; 
  username: string; 
  city?: string;
  follower_count?: number;
  following_count?: number;
  is_following?: boolean;
  joined_at?: string;
};

type SearchHistoryItem = {
  id: string;
  user_id: string;
  query: string;
  created_at: string;
};

type SearchResponse = {
  query: string;
  current_page: number;
  users: UserItem[];
};

export default function SearchPanel() {
  const [query, setQuery] = React.useState("");
  const [history, setHistory] = React.useState<UserItem[]>([]);
  const [results, setResults] = React.useState<UserItem[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [showHistory, setShowHistory] = React.useState(true);
  const router = useRouter();

  // Get auth token helper
  const getAuthToken = React.useCallback(() => {
    return typeof window !== "undefined" ? localStorage.getItem("token") : null;
  }, []);

  // Get auth headers helper
  const getAuthHeaders = React.useCallback(() => {
    const token = getAuthToken();
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;
    return headers;
  }, [getAuthToken]);

  // Handle follow/unfollow action
  async function handleFollowToggle(e: React.MouseEvent, userId: string, username: string, isCurrentlyFollowing: boolean) {
    e.stopPropagation(); // Prevent navigation when clicking follow button

    try {
      let response: Response;

      if (isCurrentlyFollowing) {
        // Unfollow (no shared helper for unfollow yet)
        response = await fetch(`${API_BASE}/unfollow`, {
          method: "POST",
          headers: getAuthHeaders(),
          body: JSON.stringify({ user_id: userId }),
        });
      } else {
        // Use shared helper for following
        response = await followUser(userId, getAuthToken());
      }

      if (response.ok) {
        // Update the specific user's follow status in results
        setResults(prevResults => 
          prevResults.map(user => 
            user.username === username 
              ? { 
                  ...user, 
                  is_following: !isCurrentlyFollowing,
                  // Also update follower count if needed
                  follower_count: isCurrentlyFollowing 
                    ? (user.follower_count || 1) - 1 
                    : (user.follower_count || 0) + 1
                }
              : user
          )
        );
      }
    } catch (error) {
      console.error("Error toggling follow:", error);
    }
  }
  async function recordSearchAndNavigate(username: string) {
    try {
      // Record the search in history
      await fetch(`${API_BASE}/searches`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ query: username }),
      });
      
      // Optimistically add to local history (avoiding duplicates)
      setHistory((prevHistory) => {
        const filtered = prevHistory.filter((item) => item.username !== username);
        return [{ username }, ...filtered].slice(0, 5);
      });
    } catch (error) {
      console.error("Error recording search:", error);
      // Continue with navigation even if recording fails
    }
    
    // Navigate to profile
    router.push(`/${username}`);
  }

  // Load search history on component mount
  React.useEffect(() => {
    async function loadHistory() {
      try {
        const token = getAuthToken();
        if (!token) return; // Skip if not authenticated

        const headers: Record<string, string> = {};
        headers.Authorization = `Bearer ${token}`;
        
        const response = await fetch(`${API_BASE}/search-history?limit=5`, { headers });
        
        if (response.ok) {
          const data: SearchHistoryItem[] = await response.json();
          
          // Map search history to UserItem format
          const mappedHistory: UserItem[] = Array.isArray(data)
            ? data.map((item) => ({ 
                id: item.id, 
                username: item.query 
              }))
            : [];
          
          setHistory(mappedHistory);
        } else {
          console.error("Failed to load search history:", response.status);
        }
      } catch (error) {
        console.error("Error loading search history:", error);
      }
    }
    
    loadHistory();
  }, []);

  // Debounced search effect
  React.useEffect(() => {
    if (query.length === 0) {
      setShowHistory(true);
      setResults([]);
      return;
    }
    
    setShowHistory(false);
    
    if (query.length < 3) {
      setResults([]);
      return;
    }

    const timeoutId = setTimeout(async () => {
      setLoading(true);
      
      try {
        const searchUrl = `${API_BASE}/searches?limit=20&page=1&query=${encodeURIComponent(query)}`;
        const response = await fetch(searchUrl, {
          headers: getAuthHeaders()
        });
        
        if (response.ok) {
          const data: SearchResponse = await response.json();
          
          // Extract users from the response
          const users = data.users || [];
          setResults(users);
        } else {
          console.error("Search request failed:", response.status);
          setResults([]);
        }
      } catch (error) {
        console.error("Search error:", error);
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 350);

    return () => clearTimeout(timeoutId);
  }, [query]);

  return (
    <div className="p-4">
      {/* Search Input */}
      <div className="mb-4">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search username..."
          className="w-full h-9 sm:h-11 md:h-12 px-4 py-2 sm:py-3 rounded-xl bg-[#e5e7eb] dark:bg-[#374151] text-gray-900 dark:text-gray-100 placeholder:text-gray-600 dark:placeholder:text-gray-400 border border-transparent focus:outline-none"
          autoFocus
        />
      </div>

      {/* Search History */}
      {showHistory && history.length > 0 && (
        <div>
          <div className="text-sm text-gray-500 mb-2">Recent searches</div>
          <div className="space-y-1">
            {history.map((item) => (
              <div 
                key={item.id || item.username} 
                className="p-2 bg-white dark:bg-gray-800 rounded-md border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer transition-colors duration-200 flex items-center justify-between"
                onClick={() => recordSearchAndNavigate(item.username)}
              >
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-gray-900 dark:text-gray-100 text-sm truncate">{item.username}</div>
                  {item.city && (
                    <div className="text-xs text-gray-500 dark:text-gray-400 truncate">📍 {item.city}</div>
                  )}
                </div>
                <div className="text-blue-600 dark:text-blue-400 text-xs font-medium ml-2 flex-shrink-0">
                  Open →
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search Results */}
      {!showHistory && (
        <div>
          <div className="text-sm text-gray-500 mb-2">
            Results {query && `for "${query}"`}
          </div>
          
          {loading ? (
            <div className="text-center py-6">Searching...</div>
          ) : results.length === 0 ? (
            <div className="text-center py-6">
              {query.length < 3 
                ? "Type at least 3 characters to search" 
                : "No results found"
              }
            </div>
          ) : (
            <div className="space-y-1">
              {results.map((user) => (
                <div 
                  key={user.id || user.username} 
                  className="p-2 bg-white dark:bg-gray-800 rounded-md border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer transition-colors duration-200 flex items-center justify-between gap-2"
                  onClick={() => recordSearchAndNavigate(user.username)}
                >
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-gray-900 dark:text-gray-100 text-sm truncate">{user.username}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-2 mt-0.5">
                      {user.city && <span className="truncate">📍 {user.city}</span>}
                      {user.follower_count !== undefined && (
                        <span className="flex-shrink-0">{user.follower_count} followers</span>
                      )}
                      {user.is_following && (
                        <span className="text-green-600 dark:text-green-400 flex-shrink-0">✓ Following</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {!user.is_following && user.id && (
                      <button
                        onClick={(e) => handleFollowToggle(e, user.id!, user.username, false)}
                        className="px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded-md transition-colors duration-200 font-medium"
                      >
                        Follow
                      </button>
                    )}
                    {user.is_following && user.id && (
                      <button
                        onClick={(e) => handleFollowToggle(e, user.id!, user.username, true)}
                        className="px-2 py-1 bg-gray-600 hover:bg-gray-700 text-white text-xs rounded-md transition-colors duration-200 font-medium"
                      >
                        Unfollow
                      </button>
                    )}
                    <div className="text-blue-600 dark:text-blue-400 text-xs font-medium">
                      View →
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}