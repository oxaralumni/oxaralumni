import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Pin, Sparkles, Heart, RotateCcw } from 'lucide-react'

const MEMORY_POLAROIDS = [
  {
    id: 1,
    year: "1994",
    title: "The Quadrangle Assembly",
    caption: "Morning hymn reverberating across the red bricks before the winter break.",
    image: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=500&auto=format&fit=crop&q=80",
    tilt: -4,
    batch: "Batch of '94",
    likes: 84
  },
  {
    id: 2,
    year: "2003",
    title: "Inter-House Athletics Shield",
    caption: "Gold house takes the relay baton in the final 10 meters! Unforgettable cheers.",
    image: "https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?w=500&auto=format&fit=crop&q=80",
    tilt: 5,
    batch: "Batch of '03",
    likes: 128
  },
  {
    id: 3,
    year: "2011",
    title: "Founder's Day Orchestra",
    caption: "Violins and brass band tuned under Father's watchful eye. Standing ovation.",
    image: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&auto=format&fit=crop&q=80",
    tilt: -2,
    batch: "Batch of '11",
    likes: 95
  },
  {
    id: 4,
    year: "2018",
    title: "The Farewell Twilight",
    caption: "Signing white shirts with permanent markers on the terrace steps.",
    image: "https://images.unsplash.com/photo-1511632765486-a01980e01a18?w=500&auto=format&fit=crop&q=80",
    tilt: 3,
    batch: "Batch of '18",
    likes: 162
  }
]

export default function LivingMemoryBoard() {
  const [likes, setLikes] = useState(
    MEMORY_POLAROIDS.reduce((acc, p) => ({ ...acc, [p.id]: p.likes }), {})
  )

  const handleLike = (id, e) => {
    e.stopPropagation()
    setLikes((prev) => ({ ...prev, [id]: prev[id] + 1 }))
  }

  return (
    <section className="relative py-24 sm:py-32 bg-[#050D15] overflow-hidden border-t border-b border-white/10">
      {/* Decorative background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] bg-[#C9A35B]/10 rounded-full blur-[140px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#C9A35B]/15 border border-[#C9A35B]/30 text-[#E2C98D] text-[10px] font-ui uppercase tracking-[0.22em] font-semibold mb-3">
              <Sparkles className="w-3 h-3 text-[#C9A35B]" />
              <span>Living Heritage Pinboard</span>
            </div>
            <h2 className="font-editorial text-3xl sm:text-5xl font-bold tracking-tight text-[#F5F0E7]">
              Scrapbook of <span className="italic font-normal text-[#C9A35B]">Brotherhood</span>
            </h2>
          </div>
          <p className="font-serif italic text-sm sm:text-base text-[#F5F0E7]/60 max-w-md">
            Click, hold, and drag any Polaroid to inspect the memory. Each snapshot is anchored in the collective spirit of Xavier's.
          </p>
        </div>

        {/* Spatial Draggable Pinboard Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-6 pt-4">
          {MEMORY_POLAROIDS.map((memory) => {
            return (
              <motion.div
                key={memory.id}
                drag
                dragConstraints={{ left: -30, right: 30, top: -30, bottom: 30 }}
                dragElastic={0.2}
                whileHover={{ scale: 1.05, rotate: 0, zIndex: 30 }}
                whileTap={{ scale: 0.98, cursor: 'grabbing' }}
                initial={{ rotate: memory.tilt }}
                className="cursor-grab select-none p-3.5 pb-5 rounded-sm bg-[#FCFAF6] text-[#07131D] shadow-[0_20px_45px_rgba(0,0,0,0.6)] border border-[#EAE3D7] flex flex-col relative group transition-shadow duration-300 hover:shadow-[0_25px_60px_rgba(201,163,91,0.3)]"
              >
                {/* Vintage Brass Thumbtack */}
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-gradient-to-tr from-[#8F6A32] via-[#E2C98D] to-[#59421A] shadow-md border border-white/40 flex items-center justify-center z-10">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#120B03]" />
                </div>

                {/* Photo frame */}
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xs bg-[#07131D]">
                  <img
                    src={memory.image}
                    alt={memory.title}
                    className="w-full h-full object-cover filter contrast-[1.05] group-hover:scale-105 transition-transform duration-500"
                    draggable="false"
                  />
                  {/* Batch Year Stamp */}
                  <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/75 text-[9px] font-ui uppercase tracking-wider text-[#E2C98D] backdrop-blur-xs font-semibold">
                    {memory.year}
                  </div>
                </div>

                {/* Handwritten Polaroids Title & Note */}
                <div className="mt-3 flex flex-col">
                  <div className="flex items-center justify-between">
                    <h3 className="font-editorial text-sm font-bold text-[#07131D] truncate">
                      {memory.title}
                    </h3>
                    <span className="text-[9px] font-ui uppercase tracking-wider text-[#8F6A32] font-semibold">
                      {memory.batch}
                    </span>
                  </div>

                  <p className="mt-1.5 text-[11px] font-serif italic text-[#07131D]/75 leading-relaxed">
                    "{memory.caption}"
                  </p>

                  {/* Interaction footer */}
                  <div className="mt-3 pt-2.5 border-t border-[#07131D]/10 flex items-center justify-between">
                    <span className="text-[8px] font-ui uppercase tracking-widest text-[#07131D]/40">
                      DRAG TO INSPECT
                    </span>
                    <button
                      onClick={(e) => handleLike(memory.id, e)}
                      className="flex items-center gap-1 text-[10px] font-ui text-[#8F6A32] hover:text-[#07131D] transition-colors"
                    >
                      <Heart className="w-3 h-3 fill-current" />
                      <span>{likes[memory.id]}</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>

      </div>
    </section>
  )
}
