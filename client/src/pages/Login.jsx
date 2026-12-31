import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Eye, EyeOff, AlertCircle, Clock, CheckCircle2, Key, X } from 'lucide-react'
import { supabase } from '../supabaseClient'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [pendingNotice, setPendingNotice] = useState(null)

  // Forgot Password Modal State
  const [showForgotModal, setShowForgotModal] = useState(false)
  const [resetEmail, setResetEmail] = useState('')
  const [resetLoading, setResetLoading] = useState(false)
  const [resetSuccess, setResetSuccess] = useState('')
  const [resetError, setResetError] = useState('')

  const navigate = useNavigate()

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setPendingNotice(null)

    const cleanEmail = email.trim().toLowerCase()

    const { data: authData, error: loginError } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password
    })

    if (loginError) {
      setError(loginError.message)
      setLoading(false)
      return
    }

    if (authData?.user) {
      // Check profile approval status & sync if missing
      let { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authData.user.id)
        .single()

      // If profile row doesn't exist yet, auto-populate from auth user_metadata
      if (!profile && authData.user.user_metadata) {
        const meta = authData.user.user_metadata
        const restoredProfile = {
          id: authData.user.id,
          email: cleanEmail,
          first_name: meta.first_name || '',
          middle_name: meta.middle_name || null,
          last_name: meta.last_name || '',
          full_name: meta.full_name || cleanEmail,
          salutation: meta.salutation || null,
          phone: meta.phone || null,
          batch: meta.batch || null,
          section: meta.section || null,
          stream: meta.stream || null,
          sub_stream: meta.sub_stream || null,
          student_id: meta.student_id || null,
          highest_education: meta.highest_education || 'High School',
          college: meta.college || null,
          degree: meta.degree || null,
          major: meta.major || null,
          location: meta.location || null,
          company: meta.company || null,
          job_title: meta.job_title || null,
          avatar_url: meta.avatar_url || null,
          marksheet_url: meta.marksheet_url || null,
          approved: Boolean(meta.approved)
        }

        const { data: created } = await supabase
          .from('profiles')
          .upsert(restoredProfile, { onConflict: 'id' })
          .select()
          .single()

        profile = created || restoredProfile
      }

      if (profile && profile.approved === false && !profile.is_admin) {
        setPendingNotice({
          name: profile.first_name || profile.full_name || 'Alumnus',
          message: 'Your profile is awaiting admin verification. Redirecting to your status page...'
        })

        setTimeout(() => {
          navigate('/directory')
        }, 2200)
        setLoading(false)
        return
      }
    }

    navigate('/')
    setLoading(false)
  }

  const handleForgotPassword = async (e) => {
    e.preventDefault()
    setResetLoading(true)
    setResetError('')
    setResetSuccess('')

    const cleanResetEmail = resetEmail.trim().toLowerCase()
    if (!cleanResetEmail) {
      setResetError('Please enter your email address.')
      setResetLoading(false)
      return
    }

    const { error: resetErr } = await supabase.auth.resetPasswordForEmail(cleanResetEmail, {
      redirectTo: `${window.location.origin}/reset-password`
    })

    if (resetErr) {
      setResetError(resetErr.message)
    } else {
      setResetSuccess(`Password reset instructions have been sent to ${cleanResetEmail}.`)
    }
    setResetLoading(false)
  }

  return (
    <div className="max-w-md mx-auto py-12 sm:py-20 px-4 sm:px-6">
      <div className="bg-white border border-[#E0E0E0] rounded-2xl shadow-sm p-7 sm:p-9 space-y-6">
        
        {/* Title Header */}
        <div>
          <h1 className="font-heading font-extrabold text-2xl text-primary tracking-tight">
            Sign In
          </h1>
          <p className="text-xs text-gray-500 font-sans mt-1">
            Sign in to your OXAR Alumni account
          </p>
        </div>

        {/* Pending Verification Notice */}
        {pendingNotice && (
          <div className="bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-xl p-4 flex items-start space-x-3 animate-fadeIn">
            <Clock className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-amber-900">Welcome, {pendingNotice.name}!</p>
              <p className="mt-0.5 leading-relaxed">{pendingNotice.message}</p>
            </div>
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl p-3.5 flex items-center space-x-2">
            <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              placeholder="name@example.com"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-gray-300 bg-white text-[#07131D] placeholder:text-gray-400 font-medium rounded-lg px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm shadow-sm transition-all"
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="block text-xs font-semibold text-gray-700">
                Password
              </label>
              <button
                type="button"
                onClick={() => {
                  setResetEmail(email)
                  setShowForgotModal(true)
                }}
                className="text-xs text-secondary hover:underline font-medium"
              >
                Forgot password?
              </button>
            </div>
            
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-gray-300 bg-white text-[#07131D] placeholder:text-gray-400 font-medium rounded-lg pl-3.5 pr-10 py-2.5 outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm shadow-sm transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Remember Me Checkbox */}
          <div className="flex items-center pt-1">
            <input
              type="checkbox"
              id="remember_me"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 text-primary rounded border-gray-300 focus:ring-primary cursor-pointer accent-primary"
            />
            <label htmlFor="remember_me" className="ml-2 block text-xs text-gray-600 cursor-pointer select-none">
              Keep me signed in on this device
            </label>
          </div>

          <button
            type="submit"
            disabled={loading || !!pendingNotice}
            className="w-full inline-flex items-center justify-center px-4 py-2.5 text-xs font-semibold rounded-lg text-white bg-primary hover:bg-primary-dark shadow-sm transition-all disabled:opacity-50 mt-2"
          >
            {loading ? <span>Signing in...</span> : <span>Sign In</span>}
          </button>
        </form>

        <div className="border-t border-gray-100 pt-4 text-center">
          <p className="text-xs text-gray-500">
            Don't have an account?{' '}
            <Link to="/join" className="text-primary font-bold hover:underline">
              Join the Network
            </Link>
          </p>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white border border-gray-200 rounded-2xl shadow-xl max-w-sm w-full p-6 space-y-5 relative">
            <button
              onClick={() => {
                setShowForgotModal(false)
                setResetSuccess('')
                setResetError('')
              }}
              className="absolute right-4 top-4 text-gray-400 hover:text-gray-600 p-1"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="space-y-1">
              <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center text-primary mb-2">
                <Key className="h-5 w-5" />
              </div>
              <h3 className="font-heading font-extrabold text-lg text-primary">
                Reset Password
              </h3>
              <p className="text-xs text-gray-500">
                Enter your registered email address and we'll send you a password recovery link.
              </p>
            </div>

            {resetError && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg p-3">
                {resetError}
              </div>
            )}

            {resetSuccess ? (
              <div className="bg-green-50 border border-green-200 text-green-800 text-xs rounded-lg p-3.5 space-y-2">
                <div className="flex items-center space-x-1.5 font-semibold text-green-900">
                  <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0" />
                  <span>Email Sent!</span>
                </div>
                <p>{resetSuccess}</p>
                <button
                  type="button"
                  onClick={() => setShowForgotModal(false)}
                  className="w-full mt-2 py-1.5 bg-green-700 text-white rounded-md text-xs font-semibold hover:bg-green-800 transition-colors"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotPassword} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="name@example.com"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    className="w-full border border-gray-300 bg-white text-[#07131D] font-medium rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary shadow-sm"
                  />
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    className="w-1/2 py-2 text-xs font-semibold border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={resetLoading}
                    className="w-1/2 py-2 text-xs font-semibold bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors disabled:opacity-50"
                  >
                    {resetLoading ? 'Sending...' : 'Send Link'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
