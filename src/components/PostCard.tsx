import React, { useState } from "react";
import Image from "next/image";
import { MoreVertical, ThumbsUp, ThumbsDown, MessageCircle } from "lucide-react";
import { API_BASE } from "../lib/api";

interface PostCardProps {
  id?: string;
  author: string;
  content: string;
  images?: string[];
  editable?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
  onUnfollow?: () => void;
  onReport?: () => void;
  showAuthor?: boolean;
  created_at?: string;
  likes_count?: number;
  dislikes_count?: number;
  comments_count?: number;
  user_reaction?: "like" | "dislike" | null;
}

export default function PostCard({ 
  id,
  author, 
  content, 
  images = [], 
  editable = false, 
  onEdit, 
  onDelete,
  onUnfollow,
  onReport,
  showAuthor = true, 
  created_at,
  likes_count = 0,
  dislikes_count = 0,
  comments_count = 0,
  user_reaction = null,
}: PostCardProps) {
  const [currentImg, setCurrentImg] = useState(0);
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const hasMultiple = images.length > 1;

  // reaction state (optimistic)
  const [likes, setLikes] = useState<number>(likes_count);
  const [dislikes, setDislikes] = useState<number>(dislikes_count);
  const [comments, setComments] = useState<number>(comments_count);
  const [reaction, setReaction] = useState<PostCardProps["user_reaction"]>(user_reaction ?? null);

  // timeout ref for debouncing API requests
  const reactionTimeoutRef = React.useRef<number | null>(null);

  // Close menu when clicking outside
  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleNext = () => {
    setCurrentImg((prev) => (prev + 1) % images.length);
  };
  const handlePrev = () => {
    setCurrentImg((prev) => (prev - 1 + images.length) % images.length);
  };

  // send final reaction to API
  const sendReaction = async (finalReaction: string | null) => {
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      await fetch(`${API_BASE}/reactions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ post_id: id, type: finalReaction ?? "none" }),
      });
    } catch (err) {
      console.error("Failed to send reaction", err);
      // We don't revert optimistic UI here — API will eventually reconcile.
    }
  };

  // toggle reaction optimistically and debounce API call
  const toggleReaction = (type: "like" | "dislike") => {
    const prev = reaction;
    let next: PostCardProps["user_reaction"] = reaction;
    // compute optimistic counts
    if (prev === type) {
      // remove reaction
      next = null;
      if (type === "like") setLikes((s) => Math.max(0, s - 1));
      else setDislikes((s) => Math.max(0, s - 1));
    } else {
      // switch or add
      next = type;
      if (type === "like") setLikes((s) => s + 1);
      else setDislikes((s) => s + 1);
      // remove previous if existed
      if (prev === "like") setLikes((s) => Math.max(0, s - 1));
      if (prev === "dislike") setDislikes((s) => Math.max(0, s - 1));
    }

    setReaction(next);

    // debounce api call
    if (reactionTimeoutRef.current) {
      window.clearTimeout(reactionTimeoutRef.current);
    }
    reactionTimeoutRef.current = window.setTimeout(() => {
      // send the final state: "like", "dislike" or "none"
      sendReaction(next);
      reactionTimeoutRef.current = null;
    }, 700);
  };

  return (
  <div className="bg-card rounded-lg shadow p-6 mx-0 max-w-full px-0 sm:px-7 md:px-14 lg:px-32">
      <div className="flex justify-between items-start mb-3">
        <div className="flex flex-col gap-0.5">
          <div className="font-semibold">{author}</div>
          {created_at && (
            <div className="text-xs text-muted-foreground">
              {new Date(created_at).toLocaleString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
                hour: "numeric",
                minute: "2-digit",
                hour12: true,
              })}
            </div>
          )}
        </div>
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
          >
            <MoreVertical className="w-5 h-5 text-gray-500" />
          </button>
          {showMenu && (
            <div className="absolute right-0 mt-1 py-1 w-36 bg-white dark:bg-gray-800 rounded-md shadow-lg border border-gray-200 dark:border-gray-700 z-10">
              {editable ? (
                <>
                  {onEdit && (
                    <button
                      onClick={() => {
                        onEdit();
                        setShowMenu(false);
                      }}
                      className="w-full px-4 py-2 text-sm text-left hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                      Edit
                    </button>
                  )}
                  {onDelete && (
                    <button
                      onClick={() => {
                        onDelete();
                        setShowMenu(false);
                      }}
                      className="w-full px-4 py-2 text-sm text-left text-red-600 hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                      Delete
                    </button>
                  )}
                </>
              ) : (
                <>
                  {onUnfollow && (
                    <button
                      onClick={() => {
                        onUnfollow();
                        setShowMenu(false);
                      }}
                      className="w-full px-4 py-2 text-sm text-left hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                      Unfollow
                    </button>
                  )}
                  {onReport && (
                    <button
                      onClick={() => {
                        onReport();
                        setShowMenu(false);
                      }}
                      className="w-full px-4 py-2 text-sm text-left text-red-600 hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                      Report
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="mb-4">{content}</div>
      {images.length > 0 && (
  <div className="flex gap-2 mb-4 items-center justify-center relative w-full">
          {hasMultiple && (
            <button
              className="absolute left-2 top-1/2 -translate-y-1/2 bg-card/80 px-2 py-1 rounded-full shadow"
              onClick={handlePrev}
            >
              ←
            </button>
          )}
          <Image
            src={images[currentImg]}
            alt="Post"
            width={384}
            height={512}
            className="w-full h-[32rem] object-cover rounded z-10"
            priority={currentImg === 0}
            unoptimized
          />
          {hasMultiple && (
            <button
              className="absolute right-2 top-1/2 -translate-y-1/2 bg-card/80 px-2 py-1 rounded-full shadow"
              onClick={handleNext}
            >
              →
            </button>
          )}
        </div>
      )}

  {/* Divider above reactions */}
  <div className="border-t border-border my-3" />

  {/* Reaction row: like | dislike  (divider)  comment */}
  <div className="flex items-center justify-between mt-2">
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2 pr-3 border-r border-border">
            <button
              onClick={() => toggleReaction("like")}
              className={`flex items-center gap-1 text-sm ${reaction === "like" ? "text-blue-500" : "text-gray-600 dark:text-gray-300"}`}
              aria-pressed={reaction === "like"}
            >
              <ThumbsUp className={`w-5 h-5 ${reaction === "like" ? "fill-current" : ""}`} />
              <span className="text-sm">{likes}</span>
            </button>

            <button
              onClick={() => toggleReaction("dislike")}
              className={`flex items-center gap-1 text-sm ml-3 ${reaction === "dislike" ? "text-blue-500" : "text-gray-600 dark:text-gray-300"}`}
              aria-pressed={reaction === "dislike"}
            >
              <ThumbsDown className={`w-5 h-5 ${reaction === "dislike" ? "fill-current" : ""}`} />
              <span className="text-sm">{dislikes}</span>
            </button>
          </div>

          <div className="flex-1" />

          <div className="flex items-center gap-2">
            <button className={`flex items-center gap-1 text-sm ${false ? "text-blue-500" : "text-gray-600 dark:text-gray-300"}`}>
              <MessageCircle className="w-5 h-5" />
              <span className="text-sm">{comments}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
