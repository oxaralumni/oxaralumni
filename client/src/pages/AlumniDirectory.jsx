import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Search,
  Filter,
  Mail,
  Linkedin,
  User,
  Lock,
  Clock,
  ShieldCheck,
  CheckCircle,
  RefreshCw,
  ArrowRight,
  ExternalLink,
  GraduationCap,
  Globe
} from 'lucide-react'
import { supabase } from '../supabaseClient'

export default function AlumniDirectory() {
  const [alumni, setAlumni] = useState([])
  const [search, setSearch] = useState('')
  const [selectedBatch, setSelectedBatch] = useState('All')
  const [selectedStream, setSelectedStream] = useState('All')
  const [loading, setLoading] = useState(true)
  const [authStatus, setAuthStatus] = useState('loading') // 'loading' | 'unauthenticated' | 'pending' | 'disapproved' | 'approved'
  const [userProfile, setUserProfile] = useState(null)
  const [checking, setChecking] = useState(false)
  const [checkMessage, setCheckMessage] = useState('')

  const checkAccessAndFetch = async (isManualCheck = false) => {
    if (isManualCheck) {
      setChecking(true)
      setCheckMessage('Checking approval status...')
    } else {
      setLoading(true)
    }

    try {
      const { data: { session } } = await supabase.auth.getSession()

      if (!session?.user) {
        setAuthStatus('unauthenticated')
        setLoading(false)
        setChecking(false)
        return
      }

      // Fetch user profile from database safely
      const { data: profile, error: profileErr } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .maybeSingle()

      if (profileErr || !profile) {
        setAuthStatus('unauthenticated')
        setLoading(false)
        setChecking(false)
        return
      }

      setUserProfile(profile)

      if (profile.disapproved) {
        setAuthStatus('disapproved')
        setLoading(false)
        setChecking(false)
        return
      }

      // Check if user is approved by admin (or is an admin)
      if (!profile.approved && !profile.is_admin) {
        setAuthStatus('pending')
        if (isManualCheck) {
          setCheckMessage('Checked: Your application is still pending council approval.')
          setTimeout(() => setCheckMessage(''), 4000)
        }
        setLoading(false)
        setChecking(false)
        return
      }

      // User is verified and approved! Fetch all approved alumni
      setAuthStatus('approved')
      const { data: alumniList, error: listError } = await supabase
        .from('profiles')
        .select('*')
        .eq('approved', true)
        .order('batch', { ascending: true })

      if (!listError && alumniList) {
        setAlumni(alumniList)
      } else {
        setAlumni([])
      }
    } catch (err) {
      console.error('Directory access check error:', err)
      setAuthStatus('unauthenticated')
    }

    setLoading(false)
    setChecking(false)
  }

  useEffect(() => {
    checkAccessAndFetch(false)

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      checkAccessAndFetch(false)
    })

    return () => {
      subscription?.unsubscribe()
    }
  }, [])

  // Filter alumni
  const filteredAlumni = alumni.filter(alum => {
    const matchesSearch =
      (alum.full_name || '').toLowerCase().includes(search.toLowerCase()) ||
      (alum.major || '').toLowerCase().includes(search.toLowerCase()) ||
      (alum.company || '').toLowerCase().includes(search.toLowerCase()) ||
      (alum.college || '').toLowerCase().includes(search.toLowerCase()) ||
      (alum.job_title || '').toLowerCase().includes(search.toLowerCase())

    const matchesBatch = selectedBatch === 'All' || alum.batch === selectedBatch
    const matchesStream = selectedStream === 'All' || alum.stream === selectedStream

    return matchesSearch && matchesBatch && matchesStream
  })

  // Extract batches for filter dropdown
  const batches = ['All', ...new Set(alumni.map(a => a.batch).filter(Boolean))].sort((a, b) => {
    if (a === 'All') return -1
    if (b === 'All') return 1
    return b.localeCompare(a)
  })

  // ────────────────────────────────────────────────────────────
  // State 1: Global Loading
  // ────────────────────────────────────────────────────────────
  if (loading || authStatus === 'loading') {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center py-20 px-4">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary mb-4" />
        <p className="text-sm font-medium text-gray-500">Verifying Alumni Directory credentials...</p>
      </div>
    )
  }

  // ────────────────────────────────────────────────────────────
  // State 2: Unauthenticated Visitor
  // ────────────────────────────────────────────────────────────
  if (authStatus === 'unauthenticated') {
    return (
      <div className="max-w-4xl mx-auto py-16 sm:py-24 px-4 sm:px-6">
        <div className="bg-white border border-[#E0E0E0] rounded-2xl p-8 sm:p-12 shadow-sm text-center relative overflow-hidden">
          <div className="w-16 h-16 sm:w-20 sm:h-20 bg-amber-50 border border-amber-200 rounded-full flex items-center justify-center mx-auto mb-6">
            <Lock className="h-8 w-8 sm:h-10 sm:w-10 text-primary" />
          </div>

          <span className="inline-block text-xxs font-bold uppercase tracking-widest text-secondary bg-[#fdf9f3] border border-amber-200 px-3 py-1 rounded-full mb-3">
            Member-Only Area
          </span>

          <h1 className="font-heading font-extrabold text-2xl sm:text-4xl text-primary mb-4">
            Alumni Directory Access Restricted
          </h1>

          <p className="font-body text-sm sm:text-base text-gray-600 max-w-xl mx-auto leading-relaxed mb-8">
            The St. Xavier's Senior Secondary School (OXAR) Alumni Directory is private and exclusively accessible to registered alumni whose graduation credentials have been verified and approved by the admin council.
          </p>

          {/* Action CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-10">
            <Link
              to="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 text-sm font-semibold rounded-lg text-white bg-primary hover:bg-primary-dark shadow-sm transition-all"
            >
              <span>Log In to View Directory</span>
              <ArrowRight className="h-4 w-4 ml-2" />
            </Link>
            <Link
              to="/join"
              className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 text-sm font-semibold rounded-lg text-primary border-2 border-primary hover:bg-gray-50 transition-all"
            >
              <span>Join the Alumni Network</span>
            </Link>
          </div>

          {/* Benefits Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-gray-100 pt-8 text-left">
            <div className="p-4 rounded-lg bg-gray-50/70 border border-gray-100">
              <ShieldCheck className="h-5 w-5 text-secondary mb-2" />
              <h4 className="font-heading font-bold text-xs text-primary mb-1">Vetted Members Only</h4>
              <p className="font-body text-xxs text-gray-500 leading-normal">
                Every alumni profile is manually checked against school graduating records.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-gray-50/70 border border-gray-100">
              <GraduationCap className="h-5 w-5 text-secondary mb-2" />
              <h4 className="font-heading font-bold text-xs text-primary mb-1">Batches 1999 &ndash; 2026</h4>
              <p className="font-body text-xxs text-gray-500 leading-normal">
                Connect with graduates across Sciences, Commerce, and Humanities.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-gray-50/70 border border-gray-100">
              <CheckCircle className="h-5 w-5 text-secondary mb-2" />
              <h4 className="font-heading font-bold text-xs text-primary mb-1">Privacy Protected</h4>
              <p className="font-body text-xxs text-gray-500 leading-normal">
                Member contact info and professional details are strictly confidential.
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ────────────────────────────────────────────────────────────
  // State 3: Authenticated but Pending Approval
  // ────────────────────────────────────────────────────────────
  if (authStatus === 'pending') {
    return (
      <div className="max-w-2xl mx-auto py-16 sm:py-24 px-4 sm:px-6">
        <div className="bg-white border border-[#E0E0E0] rounded-2xl p-8 sm:p-10 shadow-sm text-center">
          <div className="w-16 h-16 bg-amber-100 text-amber-800 rounded-full flex items-center justify-center mx-auto mb-5 border-2 border-amber-300">
            <Clock className="h-8 w-8 text-amber-700 animate-pulse" />
          </div>

          <span className="inline-block text-xxs font-bold uppercase tracking-wider text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full mb-3">
            Verification In Progress
          </span>

          <h2 className="font-heading font-extrabold text-2xl sm:text-3xl text-primary mb-3">
            Registration Awaiting Admin Approval
          </h2>

          <p className="font-body text-xs sm:text-sm text-gray-600 max-w-lg mx-auto leading-relaxed mb-6">
            Welcome, <strong className="text-primary">{userProfile?.full_name || 'Alumni Member'}</strong>! Your account details have been securely recorded in our database. To preserve member integrity, the OXAR Administrative Council verifies all registrations before granting full Directory access.
          </p>

          {/* Member Card Summary */}
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-5 max-w-md mx-auto text-left mb-6 space-y-2">
            <div className="flex justify-between items-center text-xs border-b border-gray-200 pb-2">
              <span className="text-gray-500">Registered Name:</span>
              <span className="font-semibold text-primary">{userProfile?.full_name || 'N/A'}</span>
            </div>
            <div className="flex justify-between items-center text-xs border-b border-gray-200 pb-2">
              <span className="text-gray-500">Email:</span>
              <span className="font-semibold text-primary">{userProfile?.email || 'N/A'}</span>
            </div>
            <div className="flex justify-between items-center text-xs border-b border-gray-200 pb-2">
              <span className="text-gray-500">Graduation Batch:</span>
              <span className="font-semibold text-primary">Class of {userProfile?.batch || 'N/A'}</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-gray-500">Account Status:</span>
              <span className="inline-flex items-center text-xxs font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded">
                Pending Council Approval
              </span>
            </div>
          </div>

          {checkMessage && (
            <div className="mb-5 p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl text-xs font-medium max-w-md mx-auto animate-fade-in flex items-center justify-center gap-2">
              <span>{checkMessage}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={() => checkAccessAndFetch(true)}
              disabled={checking}
              className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-2.5 text-xs font-semibold rounded-lg text-white bg-primary hover:bg-primary-dark shadow-sm transition-all disabled:opacity-70"
            >
              <RefreshCw className={`h-3.5 w-3.5 mr-2 ${checking ? 'animate-spin' : ''}`} />
              <span>{checking ? 'Checking Status...' : 'Check Verification Status'}</span>
            </button>
            <Link
              to="/"
              className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-2.5 text-xs font-semibold rounded-lg text-gray-700 border border-gray-300 hover:bg-gray-50 transition-all"
            >
              Back to Homepage
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // ────────────────────────────────────────────────────────────
  // State 3b: Disapproved
  // ────────────────────────────────────────────────────────────
  if (authStatus === 'disapproved') {
    return (
      <div className="max-w-2xl mx-auto py-16 sm:py-24 px-4 sm:px-6">
        <div className="bg-white border border-red-200 rounded-2xl p-8 sm:p-10 shadow-sm text-center">
          <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-5 border-2 border-red-200">
            <Lock className="h-8 w-8 text-red-600" />
          </div>
          <h2 className="font-heading font-extrabold text-2xl sm:text-3xl text-primary mb-3">
            Registration Review Update
          </h2>
          <p className="font-body text-xs sm:text-sm text-gray-600 max-w-lg mx-auto leading-relaxed mb-6">
            Dear <strong className="text-primary">{userProfile?.full_name}</strong>, the OXAR Administrative Council was unable to verify your alumni credentials with school records at this time.
          </p>
          <div className="bg-red-50 border border-red-100 rounded-xl p-4 max-w-md mx-auto text-xs text-red-700 mb-6 text-left space-y-1">
            <p className="font-semibold">Need assistance?</p>
            <p className="text-gray-600">Please write to <span className="font-mono text-primary font-bold">oxaralumni@gmail.com</span> with your passing year, roll number, and school marksheet for manual verification.</p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={() => checkAccessAndFetch(true)}
              disabled={checking}
              className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-2.5 text-xs font-semibold rounded-lg text-white bg-primary hover:bg-primary-dark shadow-sm transition-all disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 mr-2 ${checking ? 'animate-spin' : ''}`} />
              <span>{checking ? 'Checking...' : 'Re-Check Status'}</span>
            </button>
            <Link
              to="/"
              className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-2.5 text-xs font-semibold rounded-lg text-gray-700 border border-gray-300 hover:bg-gray-50 transition-all"
            >
              Back to Homepage
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // ────────────────────────────────────────────────────────────
  // State 4: Authenticated & Approved
  // ────────────────────────────────────────────────────────────
  return (
    <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      {/* Page Header with Verified Badge */}
      <div className="text-center mb-10">
        <div className="inline-flex items-center space-x-1.5 bg-green-50 border border-green-200 text-green-700 text-xxs font-semibold px-3 py-1 rounded-full mb-3">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Verified Alumni Directory Access</span>
        </div>
        <h1 className="font-heading font-extrabold text-3xl sm:text-4xl text-primary">Alumni Directory</h1>
        <p className="font-body text-gray-500 text-sm mt-2 max-w-xl mx-auto">
          Connect with verified St. Xavier's graduates across batches, industries, and disciplines.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-5 rounded-xl border border-[#E0E0E0] shadow-sm flex flex-col md:flex-row gap-4 mb-8">
        <div className="flex-1 relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name, company, job title, or major..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 bg-white text-[#07131D] placeholder:text-gray-400 font-medium rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all text-sm"
          />
        </div>

        {/* Batch Filter */}
        <div className="w-full md:w-48 relative">
          <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <select
            value={selectedBatch}
            onChange={(e) => setSelectedBatch(e.target.value)}
            className="w-full pl-9 pr-8 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all bg-white text-[#07131D] font-medium text-sm"
          >
            {batches.map(batch => (
              <option key={batch} value={batch}>
                {batch === 'All' ? 'All Batches' : `Batch ${batch}`}
              </option>
            ))}
          </select>
        </div>

        {/* Stream Filter */}
        <div className="w-full md:w-44">
          <select
            value={selectedStream}
            onChange={(e) => setSelectedStream(e.target.value)}
            className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all bg-white text-[#07131D] font-medium text-sm"
          >
            <option value="All">All Streams</option>
            <option value="Science">Science</option>
            <option value="Commerce">Commerce</option>
            <option value="Arts">Arts / Humanities</option>
          </select>
        </div>
      </div>

      {/* Alumni Results Grid */}
      {filteredAlumni.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-12 text-center max-w-md mx-auto">
          <User className="h-12 w-12 text-gray-300 mx-auto mb-3" />
          <h3 className="font-heading font-bold text-base text-primary mb-1">No Alumni Found</h3>
          <p className="text-xs text-gray-500 mb-4">
            No approved alumni match your current search filters. Try clearing filters or searching another keyword.
          </p>
          {(search || selectedBatch !== 'All' || selectedStream !== 'All') && (
            <button
              onClick={() => {
                setSearch('')
                setSelectedBatch('All')
                setSelectedStream('All')
              }}
              className="text-xs font-semibold text-primary underline"
            >
              Reset All Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredAlumni.map(alum => (
            <div
              key={alum.id}
              className="bg-white border border-[#E0E0E0] rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-200 flex flex-col"
            >
              <div className="flex flex-col items-center p-6 text-center flex-grow">
                {alum.avatar_url ? (
                  <img
                    src={alum.avatar_url}
                    alt={alum.full_name}
                    className="w-20 h-20 rounded-full object-cover border-2 border-primary/20 mb-4 shadow-sm"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center mb-4 border border-gray-200">
                    <User className="h-9 w-9 text-gray-400" />
                  </div>
                )}

                <h3 className="font-heading font-bold text-base text-primary mb-0.5">
                  {alum.full_name}
                </h3>

                <p className="text-xs font-semibold text-secondary mb-2">
                  Class of {alum.batch || 'Alumni'}
                </p>

                {alum.job_title && (
                  <p className="text-xs text-gray-800 font-semibold mb-0.5">
                    {alum.job_title}
                  </p>
                )}

                {alum.company && (
                  <p className="text-xs text-gray-500 font-medium mb-1">
                    {alum.company}
                  </p>
                )}

                {alum.college && (
                  <p className="text-[11px] text-gray-400 font-normal mb-2 truncate max-w-full">
                    {alum.college}
                  </p>
                )}

                <div className="flex flex-wrap gap-1 justify-center mt-2">
                  {alum.degree && (
                    <span className="inline-block bg-gray-100 text-gray-700 text-xxs font-medium rounded-md px-2 py-0.5">
                      {alum.degree}
                    </span>
                  )}
                  {alum.stream && (
                    <span className="inline-block bg-amber-50 text-amber-800 border border-amber-200 text-xxs font-medium rounded-md px-2 py-0.5">
                      {alum.stream}
                    </span>
                  )}
                  {alum.major && (
                    <span className="inline-block bg-[#f9f9fd] border border-gray-200 text-gray-600 text-xxs rounded-md px-2 py-0.5">
                      {alum.major}
                    </span>
                  )}
                </div>
              </div>

              {/* Card Footer: Mail, LinkedIn & Website */}
              <div className="bg-gray-50 border-t border-gray-100 px-6 py-3 flex justify-center space-x-5">
                {alum.email && (
                  <a
                    href={`mailto:${alum.email}`}
                    title="Send Email"
                    className="text-gray-400 hover:text-primary transition-colors"
                  >
                    <Mail className="h-4 w-4" />
                  </a>
                )}
                {alum.linkedin_url && (
                  <a
                    href={alum.linkedin_url.startsWith('http') ? alum.linkedin_url : `https://${alum.linkedin_url}`}
                    target="_blank"
                    rel="noreferrer"
                    title="LinkedIn Profile"
                    className="text-gray-400 hover:text-primary transition-colors"
                  >
                    <Linkedin className="h-4 w-4" />
                  </a>
                )}
                {alum.website_url && (
                  <a
                    href={alum.website_url.startsWith('http') ? alum.website_url : `https://${alum.website_url}`}
                    target="_blank"
                    rel="noreferrer"
                    title="Self Introduction / Portfolio"
                    className="text-gray-400 hover:text-primary transition-colors"
                  >
                    <Globe className="h-4 w-4" />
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
