import React, { useState, useEffect } from 'react'
import { User, Phone, Mail, Linkedin } from 'lucide-react'
import { supabase } from '../supabaseClient'

const INITIAL_COUNCIL = [
  { name: 'Fr. Packiam M., SJ', designation: 'Director', serial_number: 1, phone: 'choose not to display' },
  { name: 'Ankit Khatri', designation: 'President', serial_number: 2, phone: '+91 70155 28553' },
  { name: 'Srijan Girotra', designation: 'Vice President', serial_number: 3, phone: '+91 92507 17547' },
  { name: 'Lavanya Rana', designation: 'Secretary', serial_number: 4, phone: '+91 70116 16284' },
  { name: 'Aarav Rawat', designation: 'Treasurer', serial_number: 5, phone: '+91 98100 82728' },
  { name: 'Manan Kaushik', designation: 'Manager', serial_number: 6, phone: '+91 97117 98120' },
  { name: 'Harshit Gulati', designation: 'Sports Manager', serial_number: 7, phone: 'choose not to display' },
]

export default function Council() {
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.from('council_members')
      .select('*')
      .order('serial_number', { ascending: true })
      .then(async ({ data, error }) => {
        if (!error && data && data.length > 0) {
          // Deduplicate by serial_number — keep only the first occurrence of each serial number
          // This guards against duplicate DB rows from multiple seed runs
          const seen = new Set()
          const unique = data.filter(m => {
            const key = m.serial_number ?? m.name
            if (seen.has(key)) return false
            seen.add(key)
            return true
          })
          setMembers(unique)
        } else if (!error && (!data || data.length === 0)) {
          // Auto-seed hardcoded static council members into Supabase council_members table
          const { data: seeded, error: seedErr } = await supabase
            .from('council_members')
            .insert(INITIAL_COUNCIL)
            .select()
          if (!seedErr && seeded && seeded.length > 0) {
            setMembers(seeded)
          } else {
            setMembers(INITIAL_COUNCIL)
          }
        } else {
          setMembers(INITIAL_COUNCIL)
        }
        setLoading(false)
      })
  }, [])

  return (
    <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <div className="text-center mb-12">
        <h1 className="font-heading font-extrabold text-4xl text-primary tracking-tight mb-2">Council</h1>
        <p className="font-heading font-semibold text-lg text-secondary">
          Alumni Association Governing Body Members
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-primary"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {members.map((member, index) => (
            <div
              key={member.id || index}
              className="bg-white border border-gray-200/80 rounded-2xl p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow"
            >
              {/* Top Row: Avatar Left + Name & Batch Pill Right */}
              <div className="flex items-center space-x-4 mb-5">
                {member.photo_url ? (
                  <img
                    src={member.photo_url}
                    alt={member.name}
                    className="w-20 h-20 rounded-full object-cover border border-gray-100 flex-shrink-0 shadow-2xs"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0 border border-gray-200/60">
                    <User className="h-9 w-9 text-gray-400" />
                  </div>
                )}
                
                <div className="min-w-0 flex-1">
                  <h3 className="font-editorial font-bold text-xl text-gray-900 tracking-tight leading-tight truncate">
                    {member.name}
                  </h3>
                  {member.designation && (
                    <p className="font-body text-xs font-medium text-gray-500 mt-0.5 truncate">
                      {member.designation}
                    </p>
                  )}
                  {member.batch && (
                    <span className="inline-block mt-2 px-3 py-1 bg-gray-100 border border-gray-200/60 text-gray-800 rounded-md font-editorial text-xs font-semibold">
                      Class of {member.batch.replace(/^Class of\s+/i, '')}
                    </span>
                  )}
                </div>
              </div>

              {/* Horizontal Divider */}
              <div className="border-t border-gray-100 my-1 pt-4 space-y-2.5 font-body text-xs text-gray-600">
                {/* Email (Required / Primary) */}
                {member.email && (
                  <a
                    href={`mailto:${member.email}`}
                    className="flex items-center space-x-3 text-gray-600 hover:text-primary transition-colors group truncate"
                  >
                    <Mail className="h-4 w-4 text-gray-400 group-hover:text-primary flex-shrink-0" />
                    <span className="truncate">{member.email}</span>
                  </a>
                )}

                {/* Phone (Optional) */}
                {member.phone && member.phone !== 'choose not to display' && (
                  <a
                    href={`tel:${member.phone.replace(/[^0-9+]/g, '')}`}
                    className="flex items-center space-x-3 text-gray-600 hover:text-primary transition-colors group truncate"
                  >
                    <Phone className="h-4 w-4 text-gray-400 group-hover:text-primary flex-shrink-0" />
                    <span className="truncate">{member.phone}</span>
                  </a>
                )}

                {/* LinkedIn Profile (Optional) */}
                {member.linkedin && (
                  <a
                    href={member.linkedin.startsWith('http') ? member.linkedin : `https://${member.linkedin}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center space-x-3 text-gray-600 hover:text-primary transition-colors group truncate"
                  >
                    <Linkedin className="h-4 w-4 text-gray-400 group-hover:text-primary flex-shrink-0" />
                    <span className="truncate">LinkedIn Profile</span>
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
