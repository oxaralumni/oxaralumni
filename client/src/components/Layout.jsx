import React, { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { 
  Menu as MenuIcon, X, LogOut, User, Shield
} from 'lucide-react'
import { supabase } from '../supabaseClient'
import Preloader from './Preloader'
import InteractiveStarfield from './InteractiveStarfield'

export default function Layout({ children }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  
  const location = useLocation()
  const navigate = useNavigate()
  const isHomePage = location.pathname === '/'

  // Track user session
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (user) {
      supabase.from('profiles').select('*').eq('id', user.id).single().then(async ({ data }) => {
        if (!data && user.user_metadata && Object.keys(user.user_metadata).length > 0) {
          const meta = user.user_metadata
          const restored = {
            id: user.id,
            email: user.email,
            first_name: meta.first_name || '',
            last_name: meta.last_name || '',
            full_name: meta.full_name || `${meta.first_name || ''} ${meta.last_name || ''}`.trim() || user.email,
            batch: meta.batch || null,
            stream: meta.stream || null,
            highest_education: meta.highest_education || 'High School',
            approved: Boolean(meta.approved)
          }
          await supabase.from('profiles').upsert(restored, { onConflict: 'id' })
          setProfile(restored)
        } else {
          setProfile(data)
        }
      })
    } else {
      setProfile(null)
    }
  }, [user])

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false)
  }, [location.pathname])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    navigate('/')
  }

  // Complete menu links
  const navLinks = [
    { name: 'HOME', path: '/' },
    { name: 'ABOUT', path: '/about' },
    { name: 'DIRECTORY', path: '/directory' },
    { name: 'COUNCIL', path: '/council' },
    { name: 'COORDINATORS', path: '/coordinators' },
    { name: 'EVENTS', path: '/events' },
    { name: 'STORIES', path: '/news' },
    { name: 'MEMORIES', path: '/gallery' },
    { name: 'SCHOLARSHIPS', path: '/scholarships' },
    { name: 'CAREERS', path: '/careers' },
  ]

  if (user) {
    navLinks.push({ name: 'SOCIAL FEED', path: '/feed' })
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#07131D] text-[#F5F0E7] overflow-x-hidden relative">
      <Preloader />
      {!isHomePage && <InteractiveStarfield />}

      {/* Persistent Full Header (Sticky across all scroll positions) */}
      <header className="sticky top-0 z-50 px-3 sm:px-6 pt-3 pb-2 w-full flex justify-center pointer-events-auto">
        <div className="w-full max-w-7xl mx-auto flex items-center justify-between h-14 sm:h-16 px-4 sm:px-6 bg-[#07131D]/85 backdrop-blur-2xl border border-white/20 rounded-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.5)] bg-gradient-to-r from-white/[0.1] via-white/[0.04] to-white/[0.1]">

          {/* OXAR Wordmark */}
          <Link to="/" className="flex items-center group pr-3 sm:pr-5 border-r border-white/15 shrink-0">
            <span className="font-editorial text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F0E7] group-hover:text-[#C9A35B] group-hover:scale-105 transition-all duration-200 inline-block">
              OXAR
            </span>
          </Link>

          {/* Desktop Full Menu Links */}
          <nav className="hidden xl:flex items-center space-x-2 2xl:space-x-4 overflow-x-auto no-scrollbar py-1">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.path
              return (
                <Link
                  key={link.name}
                  to={link.path}
                  className={`font-ui text-[11px] uppercase tracking-[0.12em] transition-all duration-200 px-2 py-1 inline-block hover:scale-105 origin-center whitespace-nowrap ${
                    isActive
                      ? 'text-[#C9A35B] font-semibold border-b-2 border-[#C9A35B]'
                      : 'text-[#F5F0E7]/80 hover:text-[#F5F0E7]'
                  }`}
                >
                  {link.name}
                </Link>
              )
            })}
          </nav>

          {/* Desktop Action Buttons */}
          <div className="hidden xl:flex items-center space-x-3 pl-3 border-l border-white/15 shrink-0">
            {user ? (
              <div className="flex items-center space-x-3">
                {profile?.is_admin && (
                  <Link
                    to="/admin"
                    className="font-ui text-[11px] uppercase tracking-wider text-[#C9A35B] hover:text-[#E2C98D] hover:scale-105 transition-all inline-block whitespace-nowrap"
                  >
                    Admin
                  </Link>
                )}

                <Link
                  to="/profile"
                  className="flex items-center space-x-1.5 text-[11px] font-ui text-[#F5F0E7]/80 hover:text-[#C9A35B] hover:scale-105 transition-all inline-block whitespace-nowrap"
                >
                  <User className="h-3.5 w-3.5 text-[#C9A35B]" />
                  <span>{profile?.full_name?.split(' ')[0] || 'Profile'}</span>
                </Link>

                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-1 text-[11px] font-ui text-red-400 hover:text-red-300 hover:scale-105 transition-all inline-block whitespace-nowrap"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-3">
                <Link
                  to="/login"
                  className="font-ui text-[11px] font-medium uppercase tracking-[0.16em] text-[#F5F0E7]/80 hover:text-[#C9A35B] hover:scale-105 transition-all inline-block px-2 py-1 whitespace-nowrap"
                >
                  LOGIN
                </Link>

                <Link
                  to="/join"
                  className="inline-flex items-center justify-center px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#07131D] bg-[#C9A35B] hover:bg-[#E2C98D] hover:scale-105 rounded-xl transition-all shadow-md shadow-[#C9A35B]/20 whitespace-nowrap"
                >
                  JOIN
                </Link>
              </div>
            )}
          </div>

          {/* Mobile / Small Screens: Quick Actions & Hamburger */}
          <div className="flex xl:hidden items-center space-x-2 sm:space-x-3">
            {!user ? (
              <>
                <Link
                  to="/login"
                  className="font-ui text-[11px] font-medium uppercase tracking-wider text-[#F5F0E7]/80 hover:text-[#C9A35B] px-2 py-1"
                >
                  LOGIN
                </Link>
                <Link
                  to="/join"
                  className="inline-flex items-center justify-center px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#07131D] bg-[#C9A35B] hover:bg-[#E2C98D] rounded-lg shadow-sm"
                >
                  JOIN
                </Link>
              </>
            ) : (
              <Link
                to="/profile"
                className="p-1.5 rounded-lg bg-white/10 text-[#C9A35B]"
              >
                <User className="h-4 w-4" />
              </Link>
            )}

            <button
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              className="p-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/20 text-[#F5F0E7] transition-all"
              aria-label="Toggle Navigation Menu"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <MenuIcon className="w-5 h-5" />}
            </button>
          </div>

        </div>

        {/* Mobile Navigation Drawer / Dropdown */}
        {isMobileMenuOpen && (
          <div className="xl:hidden absolute top-full left-3 right-3 sm:left-6 sm:right-6 mt-2 p-4 rounded-2xl bg-[#091522]/95 backdrop-blur-3xl border border-[#C9A35B]/30 shadow-[0_25px_60px_rgba(0,0,0,0.9)] flex flex-col gap-2 z-50">
            <div className="flex flex-col space-y-1 max-h-[60vh] overflow-y-auto">
              {navLinks.map((link) => {
                const isActive = location.pathname === link.path
                return (
                  <Link
                    key={link.name}
                    to={link.path}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold uppercase tracking-[0.14em] transition-all ${
                      isActive
                        ? 'bg-[#C9A35B]/20 text-[#C9A35B] border-l-2 border-[#C9A35B]'
                        : 'text-[#F5F0E7]/80 hover:text-white hover:bg-white/[0.06]'
                    }`}
                  >
                    {link.name}
                  </Link>
                )
              })}
            </div>

            {user && (
              <div className="pt-3 border-t border-white/10 flex flex-col gap-2">
                {profile?.is_admin && (
                  <Link
                    to="/admin"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#C9A35B]/10 border border-[#C9A35B]/30 text-[#C9A35B] text-xs uppercase tracking-widest"
                  >
                    <Shield className="w-4 h-4" />
                    <span>Admin Panel</span>
                  </Link>
                )}
                <button
                  onClick={() => {
                    setIsMobileMenuOpen(false)
                    handleLogout()
                  }}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs uppercase tracking-widest text-left"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-grow relative z-10">
        {children}
      </main>
    </div>
  )
}
