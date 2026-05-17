"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function ReviewCheckInForm({ checkInId }: { checkInId: string }) {
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (comment.trim().length < 5) {
      toast.error("Please provide a meaningful review comment.");
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await fetch(`/api/checkins/${checkInId}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ comments: comment }),
      });

      if (!res.ok) throw new Error(await res.text());
      toast.success("Check-in reviewed successfully!");
      router.refresh();
      router.push("/manager/checkins");
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Failed to submit review");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Textarea
        placeholder="Enter your feedback and comments here..."
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        rows={4}
        disabled={isSubmitting}
      />
      <div className="flex justify-end">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Submitting..." : "Submit Review"}
        </Button>
      </div>
    </form>
  );
}
