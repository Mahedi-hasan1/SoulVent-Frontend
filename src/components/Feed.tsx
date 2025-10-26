"use client";
import React, { useEffect, useState, useRef, useCallback } from "react";
import PostCard from "./PostCard";
import Suggestions from "./Suggestions";

import { API_BASE } from "../lib/api";
const LIMIT = 5;

type Post = {
  id: string;
  content: string;
  images?: string[];
  author: string;
  created_at: string;
  is_own: boolean;
  likes_count?: number;
  dislikes_count?: number;
  comments_count?: number;
  user_reaction?: "like" | "dislike" | null;
};

export default function Feed() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [initialLoaded, setInitialLoaded] = useState(false);
  const feedRef = useRef<HTMLDivElement | null>(null);

  // Redirect to /auth if not logged in
  React.useEffect(() => {
    if (typeof window !== "undefined" && !localStorage.getItem("token")) {
      window.location.replace("/auth");
    }
  }, []);

  const fetchPosts = useCallback(async () => {
    if (loading || !hasMore) return;
    
    setLoading(true);
    
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const res = await fetch(`${API_BASE}/feed?limit=${LIMIT}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      
      if (data && Array.isArray(data.posts)) {
        const mappedPosts = data.posts.map((p: { 
          id: string; 
          content: string; 
          image_urls?: string[]; 
          created_at: string;
          user?: { username?: string }; 
          is_own?: boolean;
          like_count?: number;
          dislike_count?: number;
          comment_count?: number;
          user_reaction?: "like" | "dislike" | null;
        }) => ({
          id: p.id,
          content: p.content,
          images: p.image_urls,
          author: p.user?.username || "Anonymous",
          created_at: p.created_at,
          is_own: p.is_own || false,
          likes_count: p.like_count || 0,
          dislikes_count: p.dislike_count || 0,
          comments_count: p.comment_count || 0,
          user_reaction: p.user_reaction || null,
        }));

        if (mappedPosts.length > 0) {
          // API guarantees fresh posts, just append
          setPosts((prev) => [...prev, ...mappedPosts]);
          // If we get less than LIMIT posts, assume no more posts available
          setHasMore(mappedPosts.length === LIMIT);
        } else {
          setHasMore(false);
        }
      } else {
        setHasMore(false);
      }
    } catch (error) {
      console.error("Error fetching posts:", error);
      setHasMore(false);
    }
    
    setLoading(false);
  }, [loading, hasMore]);

  const handleUnfollow = async (username: string) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_BASE}/user/${username}/unfollow`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        // Optionally refresh the feed or show a success message
      }
    } catch (error) {
      console.error("Error unfollowing user:", error);
    }
  };

  const handleReport = async (postId: string) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_BASE}/post/${postId}/report`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        // Optionally show a success message
      }
    } catch (error) {
      console.error("Error reporting post:", error);
    }
  };

  // Initial load
  useEffect(() => {
    if (!initialLoaded) {
      fetchPosts();
      setInitialLoaded(true);
    }
  }, [fetchPosts, initialLoaded]);

  // Intersection Observer for detecting when last post is visible
  useEffect(() => {
    if (!hasMore || loading || !initialLoaded || posts.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const lastPost = entries[0];
        if (lastPost.isIntersecting) {
          fetchPosts();
        }
      },
      {
        root: feedRef.current,
        rootMargin: '0px', // No buffer - trigger exactly when last post starts appearing
        threshold: 0.01 // Trigger when just 1% of the last post is visible (very beginning)
      }
    );

    // Get the last post element
    const feedElement = feedRef.current;
    if (feedElement) {
      const lastPostElement = feedElement.children[posts.length - 1];
      if (lastPostElement) {
        observer.observe(lastPostElement as Element);
      }
    }

    return () => {
      observer.disconnect();
    };
  }, [hasMore, loading, initialLoaded, posts.length, fetchPosts]);

  return (
  <div ref={feedRef} className="space-y-6 h-screen overflow-y-auto pr-2 pt-0 mt-0">
      {posts.map((post) => (
        <PostCard 
          key={post.id}
          {...post}
          editable={post.is_own}
          onUnfollow={post.is_own ? undefined : () => handleUnfollow(post.author)}
          onReport={post.is_own ? undefined : () => handleReport(post.id)}
        />
      ))}
      
      {loading && (
        <div className="flex justify-center items-center py-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          <span className="ml-2 text-muted-foreground">Loading more posts...</span>
        </div>
      )}
      
      {!hasMore && posts.length > 0 && (
        <>
        <div className="text-center text-muted-foreground py-4">
          No more posts to show.
        </div>
        <div className="text-center text-muted-foreground text-base">
          You can follow user from suggestions to see their posts.
        </div>
        <div className="xl:hidden max-w-md mx-auto">
            <div className="rounded-lg bg-card p-4">
              <Suggestions />
            </div>
          </div>
        </>
      )}
      
      {!loading && posts.length === 0 && !initialLoaded && (
        <div className="text-center text-muted-foreground py-8">
          Loading posts...
        </div>
      )}

      {!loading && posts.length === 0 && initialLoaded && (
        <>
          <div className="text-center text-muted-foreground py-8">
            No posts available
          </div>
          <div className="text-center text-muted-foreground text-base mb-4">
            You can follow users from suggestions to see their posts.
          </div>
          <div className="xl:hidden max-w-md mx-auto">
            <div className="rounded-lg bg-card p-4">
              <Suggestions />
            </div>
          </div>
        </>
      )}
    </div>
  );
}