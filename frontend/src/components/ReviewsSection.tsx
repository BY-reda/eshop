import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchApi } from "@/lib/api";
import { Star, Loader2, MessageCircle, Send } from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";

interface Review {
  id: string;
  user_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

function StarRating({
  value,
  onChange,
  readOnly = false,
  size = 18,
}: {
  value: number;
  onChange?: (v: number) => void;
  readOnly?: boolean;
  size?: number;
}) {
  const [hover, setHover] = useState(0);
  const active = hover || value;
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={readOnly}
          onClick={() => onChange?.(star)}
          onMouseEnter={() => !readOnly && setHover(star)}
          onMouseLeave={() => !readOnly && setHover(0)}
          className={`transition-colors duration-150 ${readOnly ? "cursor-default" : "cursor-pointer"}`}
        >
          <Star
            size={size}
            className={`transition-colors duration-150 ${
              star <= active
                ? "fill-amber-400 text-amber-400"
                : "fill-transparent text-muted-foreground/40"
            }`}
          />
        </button>
      ))}
    </div>
  );
}

function AverageStars({ rating, count }: { rating: number; count: number }) {
  return (
    <div className="flex items-center gap-3">
      <StarRating value={Math.round(rating)} readOnly />
      <span className="text-body text-sm text-muted-foreground">
        <span className="text-foreground font-medium">{rating > 0 ? rating.toFixed(1) : "—"}</span>
        {count > 0 && ` · ${count} review${count !== 1 ? "s" : ""}`}
      </span>
    </div>
  );
}

function ReviewCard({ review, index }: { review: Review; index: number }) {
  const date = new Date(review.created_at).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, duration: 0.35 }}
      className="border border-border/60 bg-card/50 p-5 space-y-3"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-1">
          <p className="text-body text-sm font-medium">{review.user_name}</p>
          <StarRating value={review.rating} readOnly size={14} />
        </div>
        <time className="text-body text-xs text-muted-foreground shrink-0">{date}</time>
      </div>
      <p className="text-body text-sm text-muted-foreground leading-relaxed">{review.comment}</p>
    </motion.div>
  );
}

export default function ReviewsSection({ productId }: { productId: string }) {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [formOpen, setFormOpen] = useState(false);

  const { data, isLoading } = useQuery<{ reviews: Review[] }>({
    queryKey: ["reviews", productId],
    queryFn: () => fetchApi(`/reviews/product/${productId}`),
    enabled: !!productId,
  });

  const reviews = data?.reviews ?? [];
  const avgRating =
    reviews.length > 0
      ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
      : 0;

  const mutation = useMutation({
    mutationFn: (body: object) =>
      fetchApi("/reviews", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reviews", productId] });
      toast.success("Review submitted! Thank you.");
      setName("");
      setRating(0);
      setComment("");
      setFormOpen(false);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rating) return toast.error("Please select a star rating.");
    if (!name.trim()) return toast.error("Please enter your name.");
    if (!comment.trim()) return toast.error("Please write a comment.");
    mutation.mutate({ product_id: productId, user_name: name, rating, comment });
  };

  return (
    <section className="mt-20 border-t border-border/50 pt-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div className="space-y-2">
          <h2 className="text-display text-2xl flex items-center gap-2">
            <MessageCircle size={22} className="text-muted-foreground" />
            Customer Reviews
          </h2>
          {!isLoading && <AverageStars rating={avgRating} count={reviews.length} />}
        </div>
        <Button
          onClick={() => setFormOpen((o) => !o)}
          className="rounded-none text-xs tracking-[0.18em] uppercase bg-foreground text-background hover:bg-foreground/85 py-5 px-6 self-start sm:self-auto"
        >
          {formOpen ? "Cancel" : "Write a Review"}
        </Button>
      </div>

      {/* Review Form */}
      <AnimatePresence>
        {formOpen && (
          <motion.form
            key="form"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            onSubmit={handleSubmit}
            className="overflow-hidden mb-10"
          >
            <div className="border border-border/70 bg-card/40 p-6 space-y-5">
              <h3 className="text-body text-sm tracking-[0.15em] uppercase text-muted-foreground">
                Share your experience
              </h3>

              {/* Star input */}
              <div className="space-y-1.5">
                <label className="text-body text-xs tracking-widest uppercase">Rating *</label>
                <StarRating value={rating} onChange={setRating} size={24} />
              </div>

              {/* Name */}
              <div className="space-y-1.5">
                <label className="text-body text-xs tracking-widest uppercase">Your Name *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. James R."
                  className="w-full bg-background border border-border px-4 py-2.5 text-body text-sm outline-none focus:border-foreground transition-colors"
                />
              </div>

              {/* Comment */}
              <div className="space-y-1.5">
                <label className="text-body text-xs tracking-widest uppercase">Comment *</label>
                <textarea
                  rows={4}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Tell us about the quality, fit, and your overall experience…"
                  className="w-full bg-background border border-border px-4 py-2.5 text-body text-sm outline-none focus:border-foreground transition-colors resize-none"
                />
              </div>

              <Button
                type="submit"
                disabled={mutation.isPending}
                className="rounded-none text-xs tracking-[0.18em] uppercase bg-foreground text-background hover:bg-foreground/85 py-5 px-8 flex items-center gap-2"
              >
                {mutation.isPending ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Send size={14} />
                )}
                Submit Review
              </Button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Reviews List */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="animate-spin text-muted-foreground" size={24} />
        </div>
      ) : reviews.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <MessageCircle size={36} className="mx-auto mb-3 opacity-30" />
          <p className="text-body text-sm">No reviews yet. Be the first!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviews.map((review, i) => (
            <ReviewCard key={review.id} review={review} index={i} />
          ))}
        </div>
      )}
    </section>
  );
}
