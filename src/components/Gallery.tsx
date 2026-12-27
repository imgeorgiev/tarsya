"use client";

import { useState } from "react";

export function Gallery({ images, alt }: { images: string[]; alt: string }) {
  const [i, setI] = useState(0);
  return (
    <div className="space-y-2">
      <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-slate-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/api/uploads/${images[i]}`} alt={alt} className="h-full w-full object-contain" />
      </div>
      {images.length > 1 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {images.map((img, idx) => (
            <button
              key={img}
              type="button"
              onClick={() => setI(idx)}
              className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 ${idx === i ? "border-ink" : "border-transparent opacity-70"}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/uploads/${img}`} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
