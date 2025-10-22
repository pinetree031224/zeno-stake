"use client";

import { StakeComponent } from "@/components/StakeComponent";

export default function StakePage() {
  return (
    <div className="max-w-[50%] mx-auto px-8">
      <div className="space-y-6">
        {/* ZENO Stake */}
        <StakeComponent />
      </div>
    </div>
  );
}
