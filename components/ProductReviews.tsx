"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { authHeaders, getAccessToken } from "@/lib/api-auth";
import { createSupabaseBrowserClient } from "@/lib/supabase-browser";
import type { ProductReview } from "@/types/store";

type ProductReviewsProps = {
  productId: string;
};

function StarRating({
  rating,
  onRate,
  interactive = false,
}: {
  rating: number;
  onRate?: (rating: number) => void;
  interactive?: boolean;
}) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={!interactive}
          onClick={() => onRate?.(star)}
          className={interactive ? "cursor-pointer" : "cursor-default"}
          aria-label={`${star} yıldız`}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill={star <= rating ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth={1.5}
            className={`h-5 w-5 ${star <= rating ? "text-yellow-500" : "text-neutral-300"}`}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M11.48 3.499a.562.562 0 0 1 1.04 0l2.125 5.111a.563.563 0 0 0 .475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 0 0-.182.557l1.285 5.385a.562.562 0 0 1-.84.61l-4.725-2.885a.562.562 0 0 0-.586 0L6.982 20.54a.562.562 0 0 1-.84-.61l1.285-5.386a.562.562 0 0 0-.182-.557l-4.204-3.602a.563.563 0 0 1 .321-.988l5.518-.442a.563.563 0 0 0 .475-.345L11.48 3.5Z"
            />
          </svg>
        </button>
      ))}
    </div>
  );
}

export default function ProductReviews({ productId }: ProductReviewsProps) {
  const { user, isLoading: isAuthLoading } = useAuth();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [average, setAverage] = useState(0);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadReviews = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    const response = await fetch(`/api/products/${productId}/reviews`);
    if (response.ok) {
      const data = (await response.json()) as {
        reviews: ProductReview[];
        average: number;
      };
      setReviews(data.reviews);
      setAverage(data.average);
    } else {
      setLoadError("Değerlendirmeler yüklenemedi.");
    }
    setIsLoading(false);
  }, [productId]);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews, success]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!user) {
      setError("Yorum yapmak için giriş yapmalısınız.");
      return;
    }
    if (rating === 0) {
      setError("Lütfen puan verin.");
      return;
    }
    const trimmedComment = comment.trim();
    if (!trimmedComment) {
      setError("Lütfen yorum yazın.");
      return;
    }
    if (trimmedComment.length < 3) {
      setError("Yorum en az 3 karakter olmalıdır.");
      return;
    }

    setIsSubmitting(true);
    const token = await getAccessToken(supabase);
    if (!token) {
      setError("Oturum süresi dolmuş. Lütfen tekrar giriş yapın.");
      setIsSubmitting(false);
      return;
    }

    const response = await fetch(`/api/products/${productId}/reviews`, {
      method: "POST",
      headers: authHeaders(token),
      body: JSON.stringify({ rating, comment: trimmedComment }),
    });

    const data = (await response.json()) as { error?: string };

    setIsSubmitting(false);

    if (!response.ok) {
      setError(data.error ?? "Yorum kaydedilemedi.");
      return;
    }

    setRating(0);
    setComment("");
    setSuccess(true);
  }

  const userReview = user
    ? reviews.find((review) => review.user_id === user.id)
    : null;

  return (
    <section className="mt-20 border-t border-neutral-200 pt-16">
      <h2 className="text-xl font-light tracking-tight text-black">
        Değerlendirmeler
      </h2>

      <div className="mt-4 flex items-center gap-3">
        <StarRating rating={Math.floor(average)} />
        <p className="text-sm text-neutral-500">
          {isLoading
            ? "Yükleniyor..."
            : loadError
              ? loadError
              : average > 0
                ? `${average} / 5 (${reviews.length} yorum)`
                : "Henüz değerlendirme yok"}
        </p>
      </div>

      {isAuthLoading ? (
        <p className="mt-6 text-sm text-neutral-500">Yükleniyor...</p>
      ) : !user ? (
        <p className="mt-6 text-sm text-neutral-500">
          Yorum yapmak için{" "}
          <Link href="/uye-girisi" className="text-black underline">
            giriş yapın
          </Link>
          .
        </p>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="mt-8 max-w-lg space-y-4">
          {userReview && (
            <p className="text-xs text-neutral-500">
              Bu ürün için daha önce yorum yaptınız. Yeni yorumunuz mevcut
              yorumunuzun yerini alır.
            </p>
          )}
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-neutral-500">
              Puanınız
            </p>
            <div className="mt-2">
              <StarRating rating={rating} onRate={setRating} interactive />
            </div>
          </div>

          <div>
            <label htmlFor="review-comment" className="text-xs text-neutral-500">
              Yorumunuz
            </label>
            <textarea
              id="review-comment"
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="mt-1 w-full resize-none border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
              placeholder="Ürün hakkındaki düşüncelerinizi paylaşın..."
            />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}
          {success && (
            <p className="text-sm text-green-700">Yorumunuz kaydedildi.</p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="border border-black bg-black px-8 py-3 text-xs font-medium uppercase tracking-[0.15em] text-white hover:bg-neutral-800 disabled:opacity-60"
          >
            {isSubmitting ? "Gönderiliyor..." : "Yorum Gönder"}
          </button>
        </form>
      )}

      {reviews.length > 0 && (
        <div className="mt-12 space-y-6">
          {reviews.map((review) => (
            <article
              key={review.id}
              className="border-b border-neutral-100 pb-6 last:border-0"
            >
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm font-medium text-black">
                  {review.user_name}
                </p>
                <StarRating rating={review.rating} />
              </div>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                {review.comment}
              </p>
              <p className="mt-2 text-xs text-neutral-400">
                {new Intl.DateTimeFormat("tr-TR", {
                  dateStyle: "long",
                }).format(new Date(review.created_at))}
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
