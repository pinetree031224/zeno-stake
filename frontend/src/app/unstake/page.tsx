"use client";

import { UnstakeComponent } from "@/components/UnstakeComponent";

export default function UnstakePage() {
  return (
    <div className="max-w-[50%] mx-auto px-8">
      <div className="space-y-6">
        {/* Unstake */}
        <UnstakeComponent />
      </div>
    </div>
  );
}
