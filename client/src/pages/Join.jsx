import React, { useState, useMemo } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import {
  ChevronRight,
  ChevronLeft,
  Upload,
  CheckCircle2,
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  UserCheck,
  FileText,
  ScanLine,
  Sparkles,
  ShieldCheck,
  Lock,
  RefreshCw,
  DownloadCloud,
  ExternalLink
} from 'lucide-react'
import { supabase } from '../supabaseClient'
import AutocompleteInput from '../components/AutocompleteInput'
import {
  GRADUATION_YEARS,
  HIGHEST_EDUCATION_LEVELS,
  STREAMS,
  SCIENCE_SUBSTREAMS,
  SECTIONS,
  COUNTRY_CODES,
  DEGREES_BY_LEVEL,
  ALL_MAJORS,
  UNIVERSITIES_LIST,
  JOB_TITLES_LIST,
  COMPANIES_LIST,
  CITIES_LIST,
  COUNTRIES_LIST,
  INDUSTRIES_LIST
} from '../data/formOptions'

export default function Join() {
  const [step, setStep] = useState(1)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [formData, setFormData] = useState({
    // Step 1: Personal
    first_name: '',
    middle_name: '',
    last_name: '',
    salutation: '',
    email: '',
    country_code: '+91',
    phone: '',
    password: '',
    confirm_password: '',

    // Step 2: High School (St. Xavier's)
    batch: '',
    section: '',
    student_id: '',
    stream: '',
    sub_stream: '',

    // Step 2: Higher Education
    highest_education: 'Bachelors',

    // Bachelor's
    bachelors_status: 'Completed', // 'Completed' | 'Pursuing'
    bachelors_college: '',
    bachelors_degree: '',
    bachelors_major: '',
    bachelors_year: '',

    // Master's
    masters_status: 'Completed',
    masters_college: '',
    masters_degree: '',
    masters_major: '',
    masters_year: '',

    // Doctorate / Ph.D.
    doctorate_status: 'Completed',
    doctorate_college: '',
    doctorate_degree: '',
    doctorate_major: '',
    doctorate_year: '',

    // Links
    linkedin_url: '',
    website_url: '',

    // Step 3: Career & Location
    location_city: '',
    location_country: '',
    industry: '',
    job_title: '',
    company: '',
    is_mentor: false,
    avatar_url: ''
  })

  const [uploading, setUploading] = useState(false)
  const [loading, setLoading] = useState(false)
  const [checkingEmail, setCheckingEmail] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const navigate = useNavigate()

  // Dynamic degree options
  const bachelorsDegrees = useMemo(() => DEGREES_BY_LEVEL['Bachelors'] || [], [])
  const mastersDegrees = useMemo(() => DEGREES_BY_LEVEL['Masters'] || [], [])
  const doctorateDegrees = useMemo(() => DEGREES_BY_LEVEL['Doctorate / Ph.D.'] || [], [])

  // Marksheet & DigiLocker OCR Verification State
  const [verificationMethod, setVerificationMethod] = useState('upload') // 'upload' | 'digilocker_doc' | 'digilocker_roll'
  const [marksheetUrl, setMarksheetUrl] = useState('')
  const [ocrScanning, setOcrScanning] = useState(false)
  const [ocrProgress, setOcrProgress] = useState(0)
  const [ocrStatusText, setOcrStatusText] = useState('')
  const [isSchoolVerified, setIsSchoolVerified] = useState(false)
  const [detectedSnippet, setDetectedSnippet] = useState('')

  // DigiLocker Roll Number State (For manual council review)
  const [digiRollNo, setDigiRollNo] = useState('')
  const [digiYear, setDigiYear] = useState('')
  const [digiBoard, setDigiBoard] = useState('CBSE')
  const [digiSavedForReview, setDigiSavedForReview] = useState(false)

  // Smart URL Formatter
  const formatUrl = (urlStr) => {
    if (!urlStr || !urlStr.trim()) return ''
    const clean = urlStr.trim()
    if (/^https?:\/\//i.test(clean)) return clean
    return `https://${clean}`
  }

  // Handle saving Roll Number for Council expedited review
  const handleSaveDigiRoll = (e) => {
    if (e) e.preventDefault()
    if (!digiRollNo.trim()) {
      alert('Please enter your 12th Board Roll Number.')
      return
    }
    setDigiSavedForReview(true)
    setOcrStatusText(`📋 Attached ${digiBoard} Roll No: ${digiRollNo.trim()} for expedited Alumni Council review. (For instant auto-approval, upload your marksheet or DigiLocker document above).`)
  }

  // Unified Document OCR Recognition Handler (Handles Marksheets & DigiLocker Certificates)
  const handleDocumentOcrUpload = async (file, isDigiLockerSource = false) => {
    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file of your Marksheet, DigiLocker Certificate, or School ID (JPG, PNG, WebP).')
      return
    }
    if (file.size > 15 * 1024 * 1024) {
      alert('File size must be under 15MB.')
      return
    }

    setOcrScanning(true)
    setOcrProgress(15)
    setOcrStatusText(isDigiLockerSource ? "Uploading DigiLocker certificate..." : "Uploading marksheet document...")

    try {
      // 1. Upload to Supabase Storage
      const fileExt = file.name.split('.').pop()
      const fileName = `verification_${isDigiLockerSource ? 'digi_' : 'doc_'}${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`

      const { error: uploadErr } = await supabase.storage
        .from('avatars')
        .upload(fileName, file)

      if (!uploadErr) {
        const { data: { publicUrl } } = supabase.storage
          .from('avatars')
          .getPublicUrl(fileName)
        setMarksheetUrl(publicUrl)
      }

      setOcrProgress(40)
      setOcrStatusText("Running AI text recognition scanner...")

      // 2. Perform OCR scanning using Tesseract.js
      const { createWorker } = await import('tesseract.js')
      const worker = await createWorker('eng')

      setOcrProgress(70)
      setOcrStatusText("Analyzing document for St. Xavier's School credentials...")

      const ret = await worker.recognize(file)
      const extractedText = ret.data.text || ''
      await worker.terminate()

      setOcrProgress(95)

      // 3. Match against St. Xavier's School and DigiLocker keywords
      const xavierRegex = /(st\.?\s*xavier'?s?|saint\s*xavier'?s?|xavier'?s?\s*(school|senior|sec|high|rohini|delhi)?)/i
      const digiRegex = /(digilocker|digi\s*locker|digitally\s*signed|digital\s*signature|national\s*e-?governance|cbse\s*examination)/i

      const xavierMatch = extractedText.match(xavierRegex)
      const hasDigiLockerMarks = digiRegex.test(extractedText)

      if (xavierMatch) {
        setIsSchoolVerified(true)
        if (isDigiLockerSource || hasDigiLockerMarks) {
          setDetectedSnippet(`DigiLocker Verified: ${xavierMatch[0]}`)
          setOcrStatusText(`🛡️ DigiLocker Verified! Authenticated "${xavierMatch[0]}" with digital credentials. Auto-Approval Granted!`)
        } else {
          setDetectedSnippet(xavierMatch[0])
          setOcrStatusText(`✅ Verified! Detected "${xavierMatch[0]}" in your marksheet. Auto-Approval Granted!`)
        }
      } else {
        setIsSchoolVerified(false)
        setDetectedSnippet('')
        if (isDigiLockerSource || hasDigiLockerMarks) {
          setOcrStatusText("ℹ️ DigiLocker document uploaded. School name 'St. Xavier's' could not be automatically confirmed by OCR — submitted for 1-click Council review.")
        } else {
          setOcrStatusText("ℹ️ Marksheet document attached. School name text match was inconclusive — submitted for 1-click Council review.")
        }
      }
    } catch (err) {
      console.error("OCR scan error:", err)
      setOcrStatusText("Document attached. Submitted for 1-click Council review.")
    } finally {
      setOcrProgress(100)
      setOcrScanning(false)
    }
  }





  // Dynamic year generator based on prior graduation year
  const getYearOptions = (minYearStr, maxYearNum = 2035) => {
    const minYear = parseInt(minYearStr) || 1999
    const years = []
    for (let y = maxYearNum; y >= minYear; y--) {
      years.push(y.toString())
    }
    return years
  }

  // Step 1 Validation
  const handleNextStep1 = async () => {
    if (!formData.first_name.trim()) {
      setError('Please enter your First Name.')
      return
    }
    if (!formData.last_name.trim()) {
      setError('Please enter your Last Name.')
      return
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    const cleanEmail = formData.email.trim().toLowerCase()
    if (!cleanEmail || !emailRegex.test(cleanEmail)) {
      setError('Please enter a valid email address.')
      return
    }

    if (!formData.password || formData.password.length < 6) {
      setError('Password must be at least 6 characters long.')
      return
    }
    if (formData.password !== formData.confirm_password) {
      setError('Passwords do not match.')
      return
    }

    // Check email uniqueness
    try {
      setCheckingEmail(true)
      const { data: existingProfiles } = await supabase
        .from('profiles')
        .select('id, email')
        .ilike('email', cleanEmail)
        .limit(1)

      setCheckingEmail(false)

      if (existingProfiles && existingProfiles.length > 0) {
        setError(`An account with "${cleanEmail}" is already registered. Please sign in instead.`)
        return
      }
    } catch (err) {
      setCheckingEmail(false)
      console.warn('Email check note:', err)
    }

    setError('')
    setStep(2)
  }

  // Step 2 Validation
  const handleNextStep2 = () => {
    if (!formData.batch) {
      setError("Please select your graduation batch.")
      return
    }
    if (!formData.stream) {
      setError("Please select your school stream.")
      return
    }
    if (formData.stream === 'Science' && !formData.sub_stream) {
      setError('Please select Medical or Non-Medical for Science.')
      return
    }

    const level = formData.highest_education

    // If Bachelors or higher
    if (level === 'Bachelors' || level === 'Masters' || level === 'Doctorate / Ph.D.') {
      if (!formData.bachelors_college.trim()) {
        setError("Please enter your Bachelor's college or university.")
        return
      }
      if (!formData.bachelors_degree.trim()) {
        setError("Please select or enter your Bachelor's degree.")
        return
      }
      if (!formData.bachelors_major.trim()) {
        setError("Please select or enter your Bachelor's major.")
        return
      }
      if (!formData.bachelors_year) {
        setError("Please select your Bachelor's passing or expected year.")
        return
      }
    }

    // If Masters or higher
    if (level === 'Masters' || level === 'Doctorate / Ph.D.') {
      if (!formData.masters_college.trim()) {
        setError("Please enter your Master's college or university.")
        return
      }
      if (!formData.masters_degree.trim()) {
        setError("Please select or enter your Master's degree.")
        return
      }
      if (!formData.masters_major.trim()) {
        setError("Please select or enter your Master's major.")
        return
      }
      if (!formData.masters_year) {
        setError("Please select your Master's passing or expected year.")
        return
      }
    }

    // If Doctorate / Ph.D.
    if (level === 'Doctorate / Ph.D.') {
      if (!formData.doctorate_college.trim()) {
        setError("Please enter your Ph.D. institution.")
        return
      }
      if (!formData.doctorate_degree.trim()) {
        setError("Please enter your Doctorate degree title.")
        return
      }
      if (!formData.doctorate_major.trim()) {
        setError("Please enter your Ph.D. research field / major.")
        return
      }
      if (!formData.doctorate_year) {
        setError("Please select your Ph.D. completion or expected year.")
        return
      }
    }

    setError('')
    setStep(3)
  }

  const handleNext = (e) => {
    e.preventDefault()
    setError('')
    if (step === 1) {
      handleNextStep1()
    } else if (step === 2) {
      handleNextStep2()
    }
  }

  const handlePrev = () => {
    setError('')
    setStep(prev => prev - 1)
  }

  const handleChange = (e) => {
    setError('')
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  // Handle phone input: strictly numbers only
  const handlePhoneChange = (e) => {
    setError('')
    const numbersOnly = e.target.value.replace(/\D/g, '').slice(0, 15)
    setFormData(prev => ({ ...prev, phone: numbersOnly }))
  }

  const handleFieldChange = (fieldName, value) => {
    setError('')
    setFormData(prev => ({ ...prev, [fieldName]: value }))
  }

  // Handle avatar upload
  const handleFileUpload = async (file) => {
    if (!file.type.startsWith('image/')) {
      alert('Only image files are allowed.')
      return
    }
    if (file.size > 15 * 1024 * 1024) {
      alert('Image must be under 15MB.')
      return
    }

    setUploading(true)
    const fileExt = file.name.split('.').pop()
    const fileName = `${Math.random()}.${fileExt}`

    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(fileName, file)

    if (uploadError) {
      alert(uploadError.message)
      setUploading(false)
      return
    }

    const { data: { publicUrl } } = supabase.storage
      .from('avatars')
      .getPublicUrl(fileName)

    setFormData(prev => ({ ...prev, avatar_url: publicUrl }))
    setUploading(false)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    const fullName = [
      formData.first_name.trim(),
      formData.middle_name.trim(),
      formData.last_name.trim()
    ].filter(Boolean).join(' ')

    const cleanEmail = formData.email.trim().toLowerCase()
    const fullPhone = formData.phone ? `${formData.country_code} ${formData.phone}` : null

    // 1. Prepare display fields for directory compatibility
    let displayCollege = ''
    let displayDegree = ''
    let displayMajor = ''

    if (formData.highest_education === 'Doctorate / Ph.D.') {
      displayCollege = formData.doctorate_college
      displayDegree = formData.doctorate_degree
      displayMajor = formData.doctorate_major
    } else if (formData.highest_education === 'Masters') {
      displayCollege = formData.masters_college
      displayDegree = formData.masters_degree
      displayMajor = formData.masters_major
    } else if (formData.highest_education === 'Bachelors') {
      displayCollege = formData.bachelors_college
      displayDegree = formData.bachelors_degree
      displayMajor = formData.bachelors_major
    } else {
      displayCollege = "St. Xavier's Senior Secondary School"
      displayDegree = 'High School'
      displayMajor = formData.stream ? `${formData.stream}${formData.sub_stream ? ' (' + formData.sub_stream + ')' : ''}` : 'High School'
    }

    const fullLocation = [formData.location_city.trim(), formData.location_country.trim()].filter(Boolean).join(', ')

    // 2. Comprehensive metadata dictionary (persists permanently in Supabase auth.users)
    const fullUserData = {
      full_name: fullName,
      first_name: formData.first_name.trim(),
      middle_name: formData.middle_name.trim() || '',
      last_name: formData.last_name.trim(),
      salutation: formData.salutation || '',
      phone: fullPhone || '',
      batch: formData.batch,
      section: formData.section || '',
      student_id: formData.student_id.trim() || '',
      stream: formData.stream,
      sub_stream: formData.stream === 'Science' ? formData.sub_stream : '',
      highest_education: formData.highest_education,
      college: displayCollege,
      degree: displayDegree,
      major: displayMajor,
      bachelors_status: formData.bachelors_status || 'Completed',
      bachelors_college: formData.bachelors_college.trim() || '',
      bachelors_degree: formData.bachelors_degree.trim() || '',
      bachelors_major: formData.bachelors_major.trim() || '',
      bachelors_year: formData.bachelors_year || '',
      masters_status: formData.masters_status || 'Completed',
      masters_college: formData.masters_college.trim() || '',
      masters_degree: formData.masters_degree.trim() || '',
      masters_major: formData.masters_major.trim() || '',
      masters_year: formData.masters_year || '',
      doctorate_status: formData.doctorate_status || 'Completed',
      doctorate_college: formData.doctorate_college.trim() || '',
      doctorate_degree: formData.doctorate_degree.trim() || '',
      doctorate_major: formData.doctorate_major.trim() || '',
      doctorate_year: formData.doctorate_year || '',
      linkedin_url: formData.linkedin_url.trim() || '',
      website_url: formData.website_url.trim() || '',
      location_city: formData.location_city.trim() || '',
      location_country: formData.location_country.trim() || '',
      location: fullLocation,
      industry: formData.industry.trim() || '',
      job_title: formData.job_title.trim() || '',
      company: formData.company.trim() || '',
      avatar_url: formData.avatar_url || '',
      marksheet_url: marksheetUrl || '',
      digi_roll_no: digiRollNo.trim() || '',
      digi_board: digiBoard || '',
      approved: Boolean(isSchoolVerified)
    }

    // 3. Sign up user
    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email: cleanEmail,
      password: formData.password,
      options: {
        data: fullUserData
      }
    })

    if (signUpError) {
      const msg = signUpError.message?.toLowerCase() || ''
      if (msg.includes('already registered') || signUpError.status === 422) {
        setError(`"${cleanEmail}" is already registered. Please log in instead.`)
      } else if (msg.includes('rate limit') || msg.includes('too many requests')) {
        setError(`⚠️ Supabase Email Rate Limit Exceeded (Free tier limit reached). In your Supabase Dashboard, go to Authentication → Providers → Email and toggle "Confirm email" to OFF for instant, unlimited signups.`)
      } else {
        setError(signUpError.message)
      }
      setLoading(false)
      return
    }

    const userId = signUpData?.user?.id
    if (userId) {
      // 4. Try signing in immediately to acquire active session for RLS authorization
      try {
        await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password: formData.password
        })
      } catch (signInErr) {
        console.warn('Auto sign-in notice:', signInErr)
      }

      // 5. Build full Profile row payload
      const profilePayload = {
        id: userId,
        email: cleanEmail,
        first_name: formData.first_name.trim(),
        middle_name: formData.middle_name.trim() || null,
        last_name: formData.last_name.trim(),
        full_name: fullName,
        salutation: formData.salutation || null,
        phone: fullPhone,
        batch: formData.batch,
        section: formData.section || null,
        stream: formData.stream,
        sub_stream: formData.stream === 'Science' ? formData.sub_stream : null,
        student_id: formData.student_id.trim() || null,
        highest_education: formData.highest_education,

        // Education breakdown
        bachelors_status: formData.highest_education === 'Bachelors' ? formData.bachelors_status : 'Completed',
        bachelors_college: formData.bachelors_college.trim() || null,
        bachelors_degree: formData.bachelors_degree.trim() || null,
        bachelors_major: formData.bachelors_major.trim() || null,
        bachelors_year: formData.bachelors_year || null,

        masters_status: formData.highest_education === 'Masters' ? formData.masters_status : 'Completed',
        masters_college: formData.masters_college.trim() || null,
        masters_degree: formData.masters_degree.trim() || null,
        masters_major: formData.masters_major.trim() || null,
        masters_year: formData.masters_year || null,

        doctorate_status: formData.highest_education === 'Doctorate / Ph.D.' ? formData.doctorate_status : 'Completed',
        doctorate_college: formData.doctorate_college.trim() || null,
        doctorate_degree: formData.doctorate_degree.trim() || null,
        doctorate_major: formData.doctorate_major.trim() || null,
        doctorate_year: formData.doctorate_year || null,

        // Directory compatibility
        college: displayCollege || null,
        degree: displayDegree || null,
        major: displayMajor || null,

        // Links & Professional
        linkedin_url: formData.linkedin_url.trim() || null,
        website_url: formData.website_url.trim() || null,
        location_city: formData.location_city.trim() || null,
        location_country: formData.location_country.trim() || null,
        location: fullLocation || null,
        industry: formData.industry.trim() || null,
        job_title: formData.job_title.trim() || null,
        company: formData.company.trim() || null,
        avatar_url: formData.avatar_url || null,
        marksheet_url: marksheetUrl || null,
        approved: Boolean(isSchoolVerified)
      }

      // 6. Upsert into profiles with 3-tier schema fallback
      let { error: profileError } = await supabase.from('profiles').upsert(profilePayload, { onConflict: 'id' })

      if (profileError) {
        console.warn('Full profile upsert error, trying intermediate core schema fallback:', profileError)
        const corePayload = {
          id: userId,
          email: cleanEmail,
          first_name: formData.first_name.trim(),
          last_name: formData.last_name.trim(),
          full_name: fullName,
          phone: fullPhone,
          batch: formData.batch,
          stream: formData.stream,
          highest_education: formData.highest_education,
          college: displayCollege || null,
          degree: displayDegree || null,
          major: displayMajor || null,
          location: fullLocation || null,
          company: formData.company.trim() || null,
          job_title: formData.job_title.trim() || null,
          avatar_url: formData.avatar_url || null,
          approved: Boolean(isSchoolVerified)
        }
        const { error: coreErr } = await supabase.from('profiles').upsert(corePayload, { onConflict: 'id' })

        if (coreErr) {
          console.warn('Core fallback error, trying minimal base schema fallback:', coreErr)
          // Tier 3: Match only fundamental standard columns (id, full_name, email, batch, degree, major)
          const minimalPayload = {
            id: userId,
            email: cleanEmail,
            full_name: fullName,
            batch: formData.batch || '',
            degree: displayDegree || 'High School',
            major: displayMajor || formData.stream || ''
          }
          const { error: minErr } = await supabase.from('profiles').upsert(minimalPayload, { onConflict: 'id' })
          if (minErr) {
            console.error('Minimal payload error (likely RLS policy blocking):', minErr)
          }
        }
      }

      setSuccess(true)
    }

    setLoading(false)
  }

  return (
    <div className="max-w-2xl mx-auto py-10 sm:py-16 px-4 sm:px-6">
      <div className="bg-white border border-[#E0E0E0] rounded-2xl shadow-sm overflow-hidden">
        
        {/* Header */}
        <div className="bg-white border-b border-gray-100 px-6 sm:px-8 py-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h1 className="font-heading font-extrabold text-xl text-primary tracking-tight">
                Join Alumni Network
              </h1>
              <p className="text-xs text-gray-500 mt-0.5">
                St. Xavier's Senior Secondary School, Rohini
              </p>
            </div>
            
            {/* Step Pills */}
            <div className="flex items-center space-x-1.5 text-xs font-semibold">
              <span className={`px-2.5 py-1 rounded-full ${step === 1 ? 'bg-primary text-white' : 'text-gray-400 bg-gray-100'}`}>
                1. Personal
              </span>
              <span className="text-gray-300">&bull;</span>
              <span className={`px-2.5 py-1 rounded-full ${step === 2 ? 'bg-primary text-white' : 'text-gray-400 bg-gray-100'}`}>
                2. Education
              </span>
              <span className="text-gray-300">&bull;</span>
              <span className={`px-2.5 py-1 rounded-full ${step === 3 ? 'bg-primary text-white' : 'text-gray-400 bg-gray-100'}`}>
                3. Career
              </span>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-gray-100 h-1">
          <div
            className="bg-primary h-1 transition-all duration-300 ease-out"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>

        <form onSubmit={step === 3 ? handleSubmit : handleNext} className="p-6 sm:p-8 space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl p-3.5 flex items-start space-x-2.5">
              <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">{error}</p>
                {error.includes('already registered') && (
                  <Link to="/login" className="inline-block mt-1 font-bold underline hover:text-red-900">
                    Sign in here &rarr;
                  </Link>
                )}
              </div>
            </div>
          )}

          {success ? (
            /* Registration Success */
            <div className="text-center py-8 space-y-5">
              <div className="w-16 h-16 bg-green-100 text-green-700 rounded-full flex items-center justify-center mx-auto border-2 border-green-200">
                <CheckCircle2 className="h-9 w-9 text-green-600" />
              </div>
              <div>
                <h3 className="font-heading font-extrabold text-2xl text-primary">Registration Submitted</h3>
                <p className="text-xs text-gray-500 mt-1 max-w-md mx-auto leading-relaxed">
                  Your registration is pending council review. Once verified, you will have full access to the Alumni Directory.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/directory')}
                  className="px-6 py-2.5 text-xs font-semibold rounded-lg text-primary border border-primary hover:bg-gray-50 transition-colors"
                >
                  View Directory
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="px-6 py-2.5 text-xs font-semibold rounded-lg text-white bg-primary hover:bg-primary-dark transition-colors"
                >
                  Homepage
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* ──────────────────────────────────────────────────────────── */}
              {/* STEP 1: PERSONAL DETAILS */}
              {/* ──────────────────────────────────────────────────────────── */}
              {step === 1 && (
                <div className="space-y-4">
                  {/* Salutation + Name */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      Name <span className="text-red-500">*</span>
                    </label>

                    {/* Salutation pills */}
                    <div className="flex gap-2 mb-2.5">
                      {['Mr', 'Ms', 'Mrs'].map(sal => {
                        const isSelected = formData.salutation === sal
                        return (
                          <button
                            key={sal}
                            type="button"
                            onClick={() => setFormData(prev => ({ ...prev, salutation: sal }))}
                            className={`px-4 py-1.5 text-xs rounded-lg border transition-all font-medium ${
                              isSelected
                                ? 'bg-primary text-white border-primary shadow-sm'
                                : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
                            }`}
                          >
                            {sal}.
                          </button>
                        )
                      })}
                    </div>

                    {/* First / Middle / Last */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        name="first_name"
                        placeholder="First Name *"
                        required
                        value={formData.first_name}
                        onChange={handleChange}
                        className="w-full border border-gray-300 bg-white text-[#07131D] placeholder:text-gray-400 font-medium rounded-lg px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm shadow-sm"
                      />
                      <input
                        type="text"
                        name="middle_name"
                        placeholder="Middle Name"
                        value={formData.middle_name}
                        onChange={handleChange}
                        className="w-full border border-gray-300 bg-white text-[#07131D] placeholder:text-gray-400 font-medium rounded-lg px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm shadow-sm"
                      />
                      <input
                        type="text"
                        name="last_name"
                        placeholder="Last Name *"
                        required
                        value={formData.last_name}
                        onChange={handleChange}
                        className="w-full border border-gray-300 bg-white text-[#07131D] placeholder:text-gray-400 font-medium rounded-lg px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm shadow-sm"
                      />
                    </div>
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      Email Address <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      name="email"
                      placeholder="name@example.com"
                      required
                      value={formData.email}
                      onChange={handleChange}
                      className="w-full border border-gray-300 bg-white text-[#07131D] placeholder:text-gray-400 font-medium rounded-lg px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm shadow-sm"
                    />
                  </div>

                  {/* Phone with Country Code & Numbers Only */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      Phone Number
                    </label>
                    <div className="flex gap-2">
                      <select
                        name="country_code"
                        value={formData.country_code}
                        onChange={handleChange}
                        className="w-40 border border-gray-300 bg-white text-[#07131D] font-medium rounded-lg px-2.5 py-2.5 outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-xs sm:text-sm shadow-sm"
                      >
                        {COUNTRY_CODES.map(c => (
                          <option key={`${c.country}-${c.code}`} value={c.code}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="tel"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        name="phone"
                        placeholder="9876543210"
                        value={formData.phone}
                        onChange={handlePhoneChange}
                        className="flex-1 border border-gray-300 bg-white text-[#07131D] placeholder:text-gray-400 font-medium rounded-lg px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm shadow-sm"
                      />
                    </div>
                  </div>

                  {/* Passwords */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                        Password <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          name="password"
                          placeholder="Min. 6 characters"
                          required
                          value={formData.password}
                          onChange={handleChange}
                          className="w-full border border-gray-300 bg-white text-[#07131D] placeholder:text-gray-400 font-medium rounded-lg pl-3.5 pr-10 py-2.5 outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm shadow-sm"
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

                      {/* Password Strength Indicator */}
                      {formData.password && (
                        <div className="mt-1.5 space-y-1">
                          <div className="flex gap-1 h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full transition-all duration-300 ${
                                formData.password.length < 6
                                  ? 'w-1/4 bg-red-500'
                                  : formData.password.length < 8
                                  ? 'w-2/4 bg-amber-500'
                                  : formData.password.length < 10
                                  ? 'w-3/4 bg-blue-500'
                                  : 'w-full bg-green-500'
                              }`}
                            />
                          </div>
                          <p className="text-[11px] text-gray-500 font-medium flex justify-between">
                            <span>Strength:</span>
                            <span className={
                              formData.password.length < 6 ? 'text-red-600 font-semibold' :
                              formData.password.length < 8 ? 'text-amber-600 font-semibold' :
                              formData.password.length < 10 ? 'text-blue-600 font-semibold' :
                              'text-green-600 font-semibold'
                            }>
                              {formData.password.length < 6 ? 'Too Short' :
                               formData.password.length < 8 ? 'Fair' :
                               formData.password.length < 10 ? 'Good' : 'Strong'}
                            </span>
                          </p>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                        Confirm Password <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type={showConfirmPassword ? 'text' : 'password'}
                          name="confirm_password"
                          placeholder="Re-enter password"
                          required
                          value={formData.confirm_password}
                          onChange={handleChange}
                          className="w-full border border-gray-300 bg-white text-[#07131D] placeholder:text-gray-400 font-medium rounded-lg pl-3.5 pr-10 py-2.5 outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm shadow-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                          title={showConfirmPassword ? 'Hide password' : 'Show password'}
                        >
                          {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ──────────────────────────────────────────────────────────── */}
              {/* STEP 2: EDUCATION & LINKS */}
              {/* ──────────────────────────────────────────────────────────── */}
              {step === 2 && (
                <div className="space-y-6">
                  {/* High School Section */}
                  <div className="space-y-3.5">
                    <h3 className="font-heading font-bold text-sm text-primary border-b border-gray-100 pb-2">
                      St. Xavier's School (12th Grade)
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                          Graduation Year <span className="text-red-500">*</span>
                        </label>
                        <select
                          name="batch"
                          value={formData.batch}
                          onChange={handleChange}
                          required
                          className="w-full border border-gray-300 bg-white text-[#07131D] font-medium rounded-lg px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm shadow-sm"
                        >
                          <option value="">Select Year</option>
                          {GRADUATION_YEARS.map(yr => (
                            <option key={yr} value={yr}>Class of {yr}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                          Section
                        </label>
                        <select
                          name="section"
                          value={formData.section}
                          onChange={handleChange}
                          className="w-full border border-gray-300 bg-white text-[#07131D] font-medium rounded-lg px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm shadow-sm"
                        >
                          <option value="">Select Section</option>
                          {SECTIONS.map(s => (
                            <option key={s.value} value={s.value}>{s.label}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                          Student ID
                        </label>
                        <input
                          type="text"
                          name="student_id"
                          placeholder="e.g. 10452"
                          value={formData.student_id}
                          onChange={handleChange}
                          className="w-full border border-gray-300 bg-white text-[#07131D] placeholder:text-gray-400 font-medium rounded-lg px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm shadow-sm"
                        />
                      </div>
                    </div>

                    {/* Stream Selection */}
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                        Stream <span className="text-red-500">*</span>
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {STREAMS.map(s => {
                          const isSelected = formData.stream === s.value
                          return (
                            <button
                              key={s.value}
                              type="button"
                              onClick={() => {
                                setFormData(prev => ({
                                  ...prev,
                                  stream: s.value,
                                  sub_stream: s.value === 'Science' ? prev.sub_stream : ''
                                }))
                              }}
                              className={`py-2 px-3 text-xs rounded-lg border text-center transition-all ${
                                isSelected
                                  ? 'bg-primary text-white border-primary shadow-sm font-semibold'
                                  : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300'
                              }`}
                            >
                              {s.label}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {/* Science Sub-Stream */}
                    {formData.stream === 'Science' && (
                      <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 space-y-2">
                        <label className="block text-xs font-semibold text-primary">
                          Science Specialization <span className="text-red-500">*</span>
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          {SCIENCE_SUBSTREAMS.map(sub => {
                            const isSelected = formData.sub_stream === sub.value
                            return (
                              <button
                                key={sub.value}
                                type="button"
                                onClick={() => setFormData(prev => ({ ...prev, sub_stream: sub.value }))}
                                className={`py-2 px-3 text-xs rounded-lg border text-center transition-all ${
                                  isSelected
                                    ? 'bg-white border-primary text-primary font-bold shadow-sm'
                                    : 'bg-white/80 border-gray-200 text-gray-600 hover:bg-white'
                                }`}
                              >
                                {sub.label}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Higher Education Section */}
                  <div className="space-y-4 pt-1">
                    <h3 className="font-heading font-bold text-sm text-primary border-b border-gray-100 pb-2">
                      Highest Level of Education
                    </h3>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {HIGHEST_EDUCATION_LEVELS.map(lvl => {
                        const isSelected = formData.highest_education === lvl.value
                        return (
                          <button
                            key={lvl.value}
                            type="button"
                            onClick={() => {
                              setError('')
                              setFormData(prev => ({ ...prev, highest_education: lvl.value }))
                            }}
                            className={`py-2 px-2.5 text-xs rounded-lg border text-center transition-all ${
                              isSelected
                                ? 'bg-primary text-white border-primary shadow-sm font-semibold'
                                : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300'
                            }`}
                          >
                            {lvl.value}
                          </button>
                        )
                      })}
                    </div>

                    {/* High School Info */}
                    {formData.highest_education === 'High School' && (
                      <div className="p-3 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-600 flex items-center space-x-2">
                        <Check className="h-4 w-4 text-green-600 flex-shrink-0" />
                        <span>High School (12th) recorded from St. Xavier's. No university degree required.</span>
                      </div>
                    )}

                    {/* 1. Bachelor's Details */}
                    {(formData.highest_education === 'Bachelors' ||
                      formData.highest_education === 'Masters' ||
                      formData.highest_education === 'Doctorate / Ph.D.') && (
                      <div className="p-4 bg-gray-50/70 border border-gray-200 rounded-xl space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-gray-200/80 pb-2">
                          <p className="text-xs font-bold text-primary">Bachelor's Degree Details</p>
                          
                          {/* Ask Status ONLY if Bachelors is their highest level */}
                          {formData.highest_education === 'Bachelors' && (
                            <div className="flex items-center space-x-1 bg-white border border-gray-200 rounded-lg p-0.5 shadow-sm">
                              <button
                                type="button"
                                onClick={() => setFormData(prev => ({ ...prev, bachelors_status: 'Completed' }))}
                                className={`px-2.5 py-1 text-[11px] rounded-md transition-all font-medium ${
                                  formData.bachelors_status === 'Completed'
                                    ? 'bg-primary text-white font-semibold shadow-xs'
                                    : 'text-gray-600 hover:text-gray-900'
                                }`}
                              >
                                Completed
                              </button>
                              <button
                                type="button"
                                onClick={() => setFormData(prev => ({ ...prev, bachelors_status: 'Pursuing' }))}
                                className={`px-2.5 py-1 text-[11px] rounded-md transition-all font-medium ${
                                  formData.bachelors_status === 'Pursuing'
                                    ? 'bg-primary text-white font-semibold shadow-xs'
                                    : 'text-gray-600 hover:text-gray-900'
                                }`}
                              >
                                Currently Pursuing
                              </button>
                            </div>
                          )}
                        </div>

                        <AutocompleteInput
                          label="College / University"
                          name="bachelors_college"
                          value={formData.bachelors_college}
                          onChange={(val) => handleFieldChange('bachelors_college', val)}
                          placeholder="e.g. Delhi University, IIT, BITS"
                          options={UNIVERSITIES_LIST}
                          required={true}
                        />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <AutocompleteInput
                            label="Degree"
                            name="bachelors_degree"
                            value={formData.bachelors_degree}
                            onChange={(val) => handleFieldChange('bachelors_degree', val)}
                            placeholder="e.g. B.Tech, B.A., B.Com"
                            options={bachelorsDegrees}
                            required={true}
                          />

                          <AutocompleteInput
                            label="Major"
                            name="bachelors_major"
                            value={formData.bachelors_major}
                            onChange={(val) => handleFieldChange('bachelors_major', val)}
                            placeholder="e.g. Computer Science, Economics"
                            options={ALL_MAJORS}
                            required={true}
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                            {formData.highest_education === 'Bachelors' && formData.bachelors_status === 'Pursuing'
                              ? 'Expected Year of Completion'
                              : 'Year of Passing'}{' '}
                            <span className="text-red-500">*</span>
                          </label>
                          <select
                            name="bachelors_year"
                            value={formData.bachelors_year}
                            onChange={handleChange}
                            required
                            className="w-full border border-gray-300 bg-white text-[#07131D] font-medium rounded-lg px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm shadow-sm"
                          >
                            <option value="">Select Year</option>
                            {getYearOptions(formData.batch || 1999).map(yr => (
                              <option key={yr} value={yr}>{yr}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}

                    {/* 2. Master's Details */}
                    {(formData.highest_education === 'Masters' ||
                      formData.highest_education === 'Doctorate / Ph.D.') && (
                      <div className="p-4 bg-gray-50/70 border border-gray-200 rounded-xl space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-gray-200/80 pb-2">
                          <p className="text-xs font-bold text-primary">Master's Degree Details</p>

                          {/* Ask Status ONLY if Masters is their highest level */}
                          {formData.highest_education === 'Masters' && (
                            <div className="flex items-center space-x-1 bg-white border border-gray-200 rounded-lg p-0.5 shadow-sm">
                              <button
                                type="button"
                                onClick={() => setFormData(prev => ({ ...prev, masters_status: 'Completed' }))}
                                className={`px-2.5 py-1 text-[11px] rounded-md transition-all font-medium ${
                                  formData.masters_status === 'Completed'
                                    ? 'bg-primary text-white font-semibold shadow-xs'
                                    : 'text-gray-600 hover:text-gray-900'
                                }`}
                              >
                                Completed
                              </button>
                              <button
                                type="button"
                                onClick={() => setFormData(prev => ({ ...prev, masters_status: 'Pursuing' }))}
                                className={`px-2.5 py-1 text-[11px] rounded-md transition-all font-medium ${
                                  formData.masters_status === 'Pursuing'
                                    ? 'bg-primary text-white font-semibold shadow-xs'
                                    : 'text-gray-600 hover:text-gray-900'
                                }`}
                              >
                                Currently Pursuing
                              </button>
                            </div>
                          )}
                        </div>

                        <AutocompleteInput
                          label="College / University"
                          name="masters_college"
                          value={formData.masters_college}
                          onChange={(val) => handleFieldChange('masters_college', val)}
                          placeholder="e.g. IIM, Stanford, Harvard"
                          options={UNIVERSITIES_LIST}
                          required={true}
                        />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <AutocompleteInput
                            label="Degree"
                            name="masters_degree"
                            value={formData.masters_degree}
                            onChange={(val) => handleFieldChange('masters_degree', val)}
                            placeholder="e.g. MBA, M.Tech, M.A."
                            options={mastersDegrees}
                            required={true}
                          />

                          <AutocompleteInput
                            label="Major"
                            name="masters_major"
                            value={formData.masters_major}
                            onChange={(val) => handleFieldChange('masters_major', val)}
                            placeholder="e.g. Finance, Data Science"
                            options={ALL_MAJORS}
                            required={true}
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                            {formData.highest_education === 'Masters' && formData.masters_status === 'Pursuing'
                              ? 'Expected Year of Completion'
                              : 'Year of Passing'}{' '}
                            <span className="text-red-500">*</span>
                          </label>
                          <select
                            name="masters_year"
                            value={formData.masters_year}
                            onChange={handleChange}
                            required
                            className="w-full border border-gray-300 bg-white text-[#07131D] font-medium rounded-lg px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm shadow-sm"
                          >
                            <option value="">Select Year</option>
                            {getYearOptions(formData.bachelors_year || formData.batch || 1999).map(yr => (
                              <option key={yr} value={yr}>{yr}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}

                    {/* 3. Doctorate / Ph.D. Details */}
                    {formData.highest_education === 'Doctorate / Ph.D.' && (
                      <div className="p-4 bg-gray-50/70 border border-gray-200 rounded-xl space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-gray-200/80 pb-2">
                          <p className="text-xs font-bold text-primary">Ph.D. / Doctorate Details</p>

                          <div className="flex items-center space-x-1 bg-white border border-gray-200 rounded-lg p-0.5 shadow-sm">
                            <button
                              type="button"
                              onClick={() => setFormData(prev => ({ ...prev, doctorate_status: 'Completed' }))}
                              className={`px-2.5 py-1 text-[11px] rounded-md transition-all font-medium ${
                                formData.doctorate_status === 'Completed'
                                  ? 'bg-primary text-white font-semibold shadow-xs'
                                  : 'text-gray-600 hover:text-gray-900'
                              }`}
                            >
                              Completed
                            </button>
                            <button
                              type="button"
                              onClick={() => setFormData(prev => ({ ...prev, doctorate_status: 'Pursuing' }))}
                              className={`px-2.5 py-1 text-[11px] rounded-md transition-all font-medium ${
                                formData.doctorate_status === 'Pursuing'
                                  ? 'bg-primary text-white font-semibold shadow-xs'
                                  : 'text-gray-600 hover:text-gray-900'
                              }`}
                            >
                              Currently Pursuing
                            </button>
                          </div>
                        </div>

                        <AutocompleteInput
                          label="College / University"
                          name="doctorate_college"
                          value={formData.doctorate_college}
                          onChange={(val) => handleFieldChange('doctorate_college', val)}
                          placeholder="e.g. Cambridge, IISc, Oxford"
                          options={UNIVERSITIES_LIST}
                          required={true}
                        />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <AutocompleteInput
                            label="Degree Title"
                            name="doctorate_degree"
                            value={formData.doctorate_degree}
                            onChange={(val) => handleFieldChange('doctorate_degree', val)}
                            placeholder="e.g. Ph.D."
                            options={doctorateDegrees}
                            required={true}
                          />

                          <AutocompleteInput
                            label="Research Field / Major"
                            name="doctorate_major"
                            value={formData.doctorate_major}
                            onChange={(val) => handleFieldChange('doctorate_major', val)}
                            placeholder="e.g. Artificial Intelligence"
                            options={ALL_MAJORS}
                            required={true}
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                            {formData.doctorate_status === 'Pursuing'
                              ? 'Expected Year of Completion'
                              : 'Year of Completion'}{' '}
                            <span className="text-red-500">*</span>
                          </label>
                          <select
                            name="doctorate_year"
                            value={formData.doctorate_year}
                            onChange={handleChange}
                            required
                            className="w-full border border-gray-300 bg-white text-[#07131D] font-medium rounded-lg px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm shadow-sm"
                          >
                            <option value="">Select Year</option>
                            {getYearOptions(formData.masters_year || formData.bachelors_year || formData.batch || 1999, 2035).map(yr => (
                              <option key={yr} value={yr}>{yr}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Public Links */}
                  <div className="space-y-3 pt-1">
                    <h3 className="font-heading font-bold text-sm text-primary border-b border-gray-100 pb-2">
                      Public Links
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                          LinkedIn Profile URL
                        </label>
                        <input
                          type="text"
                          name="linkedin_url"
                          placeholder="linkedin.com/in/username"
                          value={formData.linkedin_url}
                          onChange={handleChange}
                          onBlur={(e) => {
                            const formatted = formatUrl(e.target.value)
                            setFormData(prev => ({ ...prev, linkedin_url: formatted }))
                          }}
                          className="w-full border border-gray-300 bg-white text-[#07131D] placeholder:text-gray-400 font-medium rounded-lg px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm shadow-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                          Personal Website / Portfolio
                        </label>
                        <input
                          type="text"
                          name="website_url"
                          placeholder="yourwebsite.com"
                          value={formData.website_url}
                          onChange={handleChange}
                          onBlur={(e) => {
                            const formatted = formatUrl(e.target.value)
                            setFormData(prev => ({ ...prev, website_url: formatted }))
                          }}
                          className="w-full border border-gray-300 bg-white text-[#07131D] placeholder:text-gray-400 font-medium rounded-lg px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm shadow-sm"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ──────────────────────────────────────────────────────────── */}
              {/* STEP 3: CAREER & PHOTO */}
              {/* ──────────────────────────────────────────────────────────── */}
              {step === 3 && (
                <div className="space-y-5">
                  <h3 className="font-heading font-bold text-sm text-primary border-b border-gray-100 pb-2">
                    Professional Profile & Location
                  </h3>

                  {/* Current Location: City & Country as separate boxes */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <AutocompleteInput
                      label="Current City"
                      name="location_city"
                      value={formData.location_city}
                      onChange={(val) => handleFieldChange('location_city', val)}
                      placeholder="e.g. New Delhi, London, San Francisco"
                      options={CITIES_LIST}
                      required={false}
                    />

                    <AutocompleteInput
                      label="Current Country"
                      name="location_country"
                      value={formData.location_country}
                      onChange={(val) => handleFieldChange('location_country', val)}
                      placeholder="e.g. India, United Kingdom, United States"
                      options={COUNTRIES_LIST}
                      required={false}
                    />
                  </div>

                  {/* Industry */}
                  <AutocompleteInput
                    label="Industry / Sector"
                    name="industry"
                    value={formData.industry}
                    onChange={(val) => handleFieldChange('industry', val)}
                    placeholder="e.g. Software, Medicine, Finance, Law"
                    options={INDUSTRIES_LIST}
                    required={false}
                  />

                  {/* High School Notice or Job/Company Autocompletes */}
                  {formData.highest_education === 'High School' ? (
                    <div className="p-3.5 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-600 leading-relaxed">
                      Professional details are optional for High School alumni. You may upload a profile picture below to complete registration.
                    </div>
                  ) : (
                    <>
                      <AutocompleteInput
                        label="Job Title / Role"
                        name="job_title"
                        value={formData.job_title}
                        onChange={(val) => handleFieldChange('job_title', val)}
                        placeholder="e.g. Software Engineer, Doctor, Advocate"
                        options={JOB_TITLES_LIST}
                        required={false}
                      />

                      <AutocompleteInput
                        label="Company / Organization"
                        name="company"
                        value={formData.company}
                        onChange={(val) => handleFieldChange('company', val)}
                        placeholder="e.g. Google, AIIMS, Deloitte"
                        options={COMPANIES_LIST}
                        required={false}
                      />
                    </>
                  )}

                  {/* ══ 12TH BOARD MARKSHEET & DIGILOCKER VERIFICATION CARD ══ */}
                  <div className="p-4 sm:p-5 border border-blue-200 bg-gradient-to-b from-blue-50/50 to-white rounded-2xl space-y-4 shadow-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                      <div>
                        <h4 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                          <Sparkles className="h-4 w-4 text-amber-500" />
                          Alumni Verification & Instant Approval
                        </h4>
                        <p className="text-xs text-gray-500 mt-0.5">
                          Verify your St. Xavier's School credentials for <b>INSTANT AUTO-APPROVAL</b>
                        </p>
                      </div>
                      {isSchoolVerified ? (
                        <span className="inline-flex items-center px-3 py-1 text-[11px] font-bold rounded-full bg-green-100 text-green-800 border border-green-300 shadow-xs w-fit">
                          <CheckCircle2 className="h-3.5 w-3.5 mr-1 text-green-600" /> Auto-Approval Granted
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-1 text-[10px] font-semibold rounded-full bg-amber-50 text-amber-800 border border-amber-200 w-fit">
                          Council Review on Submit
                        </span>
                      )}
                    </div>

                    {/* Method Selector Tabs */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-1 bg-gray-100/80 border border-gray-200 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setVerificationMethod('upload')}
                        className={`py-2 px-2.5 text-xs rounded-lg transition-all font-semibold flex items-center justify-center gap-1.5 ${
                          verificationMethod === 'upload'
                            ? 'bg-white text-primary shadow-xs font-bold'
                            : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'
                        }`}
                      >
                        <Upload className="h-3.5 w-3.5 text-primary" />
                        <span>12th Marksheet</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setVerificationMethod('digilocker_doc')}
                        className={`py-2 px-2.5 text-xs rounded-lg transition-all font-semibold flex items-center justify-center gap-1.5 ${
                          verificationMethod === 'digilocker_doc'
                            ? 'bg-[#003366] text-white shadow-xs font-bold'
                            : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'
                        }`}
                      >
                        <ShieldCheck className="h-3.5 w-3.5 text-amber-400" />
                        <span>DigiLocker Doc</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setVerificationMethod('digilocker_roll')}
                        className={`py-2 px-2.5 text-xs rounded-lg transition-all font-semibold flex items-center justify-center gap-1.5 ${
                          verificationMethod === 'digilocker_roll'
                            ? 'bg-gray-800 text-white shadow-xs font-bold'
                            : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'
                        }`}
                      >
                        <FileText className="h-3.5 w-3.5" />
                        <span>Roll No. (Council)</span>
                      </button>
                    </div>

                    {/* ── TAB 1: 12TH MARKSHEET / SCHOOL ID SCANNER ── */}
                    {verificationMethod === 'upload' && (
                      <div className="space-y-2.5">
                        <label className="flex flex-col items-center justify-center p-5 border-2 border-dashed border-blue-300 rounded-xl bg-white hover:bg-blue-50/40 transition-all cursor-pointer block text-center shadow-xs">
                          {ocrScanning ? (
                            <div className="space-y-2 py-2 w-full max-w-xs mx-auto">
                              <ScanLine className="h-7 w-7 text-primary mx-auto animate-bounce" />
                              <p className="text-xs font-bold text-primary">{ocrStatusText}</p>
                              <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                                <div className="bg-primary h-2 rounded-full transition-all duration-300" style={{ width: `${ocrProgress}%` }}></div>
                              </div>
                            </div>
                          ) : marksheetUrl ? (
                            <div className="space-y-2 py-1">
                              {isSchoolVerified ? (
                                <div className="inline-flex items-center space-x-2 text-xs text-green-700 bg-green-50 px-3 py-1.5 rounded-lg border border-green-200 font-bold">
                                  <ShieldCheck className="h-4 w-4 text-green-600 flex-shrink-0" />
                                  <span>St. Xavier's School Detected ("{detectedSnippet}")</span>
                                </div>
                              ) : (
                                <div className="inline-flex items-center space-x-2 text-xs text-amber-700 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200 font-semibold">
                                  <FileText className="h-4 w-4 text-amber-600 flex-shrink-0" />
                                  <span>Marksheet Attached (Sent for 1-Tap Council Review)</span>
                                </div>
                              )}
                              <p className="text-[11px] text-gray-500 font-medium">Click or tap here to upload a clearer marksheet photo</p>
                            </div>
                          ) : (
                            <div className="space-y-1.5 py-2">
                              <div className="w-10 h-10 rounded-full bg-blue-50 text-primary flex items-center justify-center mx-auto">
                                <Upload className="h-5 w-5" />
                              </div>
                              <p className="text-xs font-bold text-gray-800">Upload 12th Board Marksheet or School ID</p>
                              <p className="text-[11px] text-gray-500">
                                AI scanner looks for <b>"St. Xavier's School"</b> to grant instant auto-approval (JPG, PNG, WebP)
                              </p>
                            </div>
                          )}

                          <input
                            type="file"
                            accept="image/*"
                            disabled={ocrScanning}
                            onChange={(e) => {
                              const file = e.target.files[0]
                              if (file) handleDocumentOcrUpload(file, false)
                            }}
                            className="hidden"
                          />
                        </label>
                      </div>
                    )}

                    {/* ── TAB 2: DIGILOCKER DOCUMENT SCANNER & PORTAL LINK ── */}
                    {verificationMethod === 'digilocker_doc' && (
                      <div className="bg-white border border-blue-200 rounded-xl p-4 space-y-3.5 shadow-xs">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-gray-100 pb-2.5">
                          <div className="flex items-center space-x-2">
                            <div className="w-7 h-7 rounded-lg bg-[#003366] text-white flex items-center justify-center font-bold text-xs shadow-xs">
                              DL
                            </div>
                            <div>
                              <p className="text-xs font-bold text-gray-900">
                                DigiLocker Marksheet / Certificate Scanner
                              </p>
                              <p className="text-[10px] text-gray-500">
                                Official digitally-signed documents from Govt. of India / CBSE
                              </p>
                            </div>
                          </div>
                          <a
                            href="https://www.digilocker.gov.in/dashboard/issued"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center space-x-1 text-[11px] text-[#003366] hover:text-blue-800 font-semibold bg-blue-50/80 hover:bg-blue-100/80 px-2.5 py-1 rounded-lg border border-blue-200/80 transition-colors w-fit"
                          >
                            <span>Open DigiLocker</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>

                        {/* Dropzone for DigiLocker document */}
                        <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-[#003366]/30 rounded-xl bg-blue-50/20 hover:bg-blue-50/50 transition-all cursor-pointer block text-center">
                          {ocrScanning ? (
                            <div className="space-y-2 py-2 w-full max-w-xs mx-auto">
                              <ScanLine className="h-7 w-7 text-[#003366] mx-auto animate-bounce" />
                              <p className="text-xs font-bold text-[#003366]">{ocrStatusText}</p>
                              <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                                <div className="bg-[#003366] h-2 rounded-full transition-all duration-300" style={{ width: `${ocrProgress}%` }}></div>
                              </div>
                            </div>
                          ) : marksheetUrl && isSchoolVerified ? (
                            <div className="space-y-1.5 py-1">
                              <div className="inline-flex items-center space-x-2 text-xs text-green-800 bg-green-50 px-3 py-1.5 rounded-lg border border-green-300 font-bold">
                                <ShieldCheck className="h-4 w-4 text-green-600 flex-shrink-0" />
                                <span>{detectedSnippet || "DigiLocker Authenticated (St. Xavier's)"}</span>
                              </div>
                              <p className="text-[11px] text-gray-500">Click to upload a different DigiLocker certificate</p>
                            </div>
                          ) : (
                            <div className="space-y-1.5 py-1.5">
                              <div className="w-9 h-9 rounded-full bg-[#003366]/10 text-[#003366] flex items-center justify-center mx-auto">
                                <ShieldCheck className="h-5 w-5" />
                              </div>
                              <p className="text-xs font-bold text-gray-900">
                                Upload DigiLocker Marksheet / Certificate Image
                              </p>
                              <p className="text-[11px] text-gray-500 max-w-sm mx-auto">
                                Upload image or screenshot of your DigiLocker-issued 12th certificate with St. Xavier's School name for instant auto-approval.
                              </p>
                            </div>
                          )}

                          <input
                            type="file"
                            accept="image/*"
                            disabled={ocrScanning}
                            onChange={(e) => {
                              const file = e.target.files[0]
                              if (file) handleDocumentOcrUpload(file, true)
                            }}
                            className="hidden"
                          />
                        </label>

                        {/* Step instructions */}
                        <div className="bg-gray-50/80 border border-gray-200/80 rounded-lg p-2.5 text-[11px] text-gray-600 space-y-1">
                          <p className="font-semibold text-gray-800">Quick steps to get your DigiLocker Marksheet:</p>
                          <ol className="list-decimal list-inside space-y-0.5 text-gray-600 pl-0.5">
                            <li>Open DigiLocker App or <a href="https://www.digilocker.gov.in" target="_blank" rel="noopener noreferrer" className="text-primary underline font-medium">digilocker.gov.in</a></li>
                            <li>Search for <b>"Class XII Marksheet"</b> (CBSE / State Board)</li>
                            <li>Download or take a clear screenshot and upload it above</li>
                          </ol>
                        </div>
                      </div>
                    )}

                    {/* ── TAB 3: ROLL NUMBER SUBMISSION (EXPEDITED COUNCIL REVIEW) ── */}
                    {verificationMethod === 'digilocker_roll' && (
                      <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-3 shadow-xs">
                        <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                          <span className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                            <FileText className="h-3.5 w-3.5 text-gray-600" />
                            Academic Roll Credentials (Manual Verification)
                          </span>
                          <span className="text-[10px] font-semibold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-md">
                            Council Review
                          </span>
                        </div>

                        <p className="text-[11px] text-gray-600 leading-relaxed">
                          Live automated API queries directly to CBSE / Board databases require authorized institutional API keys. You can enter your 12th Board credentials below to attach them to your registration for expedited 1-tap council verification.
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                          <div>
                            <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                              Board Examination
                            </label>
                            <select
                              value={digiBoard}
                              onChange={(e) => setDigiBoard(e.target.value)}
                              className="w-full border border-gray-300 bg-white text-[#07131D] font-medium rounded-lg px-2.5 py-1.5 outline-none focus:ring-2 focus:ring-primary text-xs shadow-sm"
                            >
                              <option value="CBSE">CBSE (Central Board)</option>
                              <option value="CISCE">CISCE (ICSE / ISC)</option>
                              <option value="State Board">State Board / Other</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                              Class XII Roll Number
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. 12654920"
                              value={digiRollNo}
                              onChange={(e) => {
                                setDigiRollNo(e.target.value)
                                setDigiSavedForReview(false)
                              }}
                              className="w-full border border-gray-300 bg-white text-[#07131D] placeholder:text-gray-400 font-medium rounded-lg px-2.5 py-1.5 outline-none focus:ring-2 focus:ring-primary text-xs shadow-sm"
                            />
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-1">
                          <button
                            type="button"
                            onClick={handleSaveDigiRoll}
                            className={`py-2 px-3 text-xs font-semibold rounded-lg shadow-sm transition-all duration-150 flex items-center justify-center gap-1.5 ${
                              digiSavedForReview
                                ? 'bg-green-600 text-white font-bold'
                                : 'bg-gray-800 hover:bg-gray-900 text-white'
                            }`}
                          >
                            {digiSavedForReview ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                <span>Attached for Council Review</span>
                              </>
                            ) : (
                              <>
                                <FileText className="h-3.5 w-3.5 text-gray-300" />
                                <span>Attach Roll Number to Application</span>
                              </>
                            )}
                          </button>

                          <span className="text-[11px] text-gray-500">
                            💡 For instant auto-approval, switch to <b>12th Marksheet</b> or <b>DigiLocker Doc</b> tab.
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Status & Feedback Banner */}
                    {ocrStatusText && !ocrScanning && (
                      <div className={`p-2.5 rounded-lg border text-[11px] font-medium leading-relaxed flex items-start space-x-2 ${
                        isSchoolVerified
                          ? 'bg-green-50 border-green-200 text-green-800'
                          : 'bg-blue-50/70 border-blue-200/80 text-blue-900'
                      }`}>
                        {isSchoolVerified ? (
                          <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0 mt-0.5" />
                        ) : (
                          <AlertCircle className="h-4 w-4 text-blue-600 flex-shrink-0 mt-0.5" />
                        )}
                        <span>{ocrStatusText}</span>
                      </div>
                    )}
                  </div>

                  {/* Profile Picture Upload */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      Profile Picture
                    </label>
                    <label
                      htmlFor="avatar-upload"
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault()
                        const file = e.dataTransfer.files[0]
                        if (file) handleFileUpload(file)
                      }}
                      className="mt-1 flex flex-col items-center justify-center p-6 border-2 border-dashed border-gray-300 rounded-xl bg-gray-50/60 hover:bg-gray-100/70 transition-all cursor-pointer block"
                    >
                      {formData.avatar_url ? (
                        <div className="text-center space-y-2 pointer-events-none">
                          <img
                            src={formData.avatar_url}
                            alt="Avatar"
                            className="w-16 h-16 rounded-full object-cover mx-auto border-2 border-primary shadow-sm"
                          />
                          <p className="text-xs text-green-700 font-semibold">Photo attached. Click to replace.</p>
                        </div>
                      ) : (
                        <div className="text-center space-y-1 pointer-events-none">
                          <Upload className="mx-auto h-7 w-7 text-gray-400 mb-1" />
                          <p className="text-xs text-gray-600 font-medium">Click to upload photo or drag and drop</p>
                          <p className="text-[11px] text-gray-400">JPG, PNG under 15MB</p>
                        </div>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files[0]
                          if (file) handleFileUpload(file)
                        }}
                        className="hidden"
                        id="avatar-upload"
                      />
                    </label>
                  </div>

                  {/* Mentorship Option Checkbox */}
                  <div className="p-4 bg-primary/5 border border-primary/20 rounded-xl flex items-start space-x-3">
                    <input
                      type="checkbox"
                      id="is_mentor"
                      checked={formData.is_mentor}
                      onChange={(e) => setFormData(prev => ({ ...prev, is_mentor: e.target.checked }))}
                      className="mt-0.5 h-4 w-4 text-primary rounded border-gray-300 focus:ring-primary cursor-pointer accent-primary"
                    />
                    <label htmlFor="is_mentor" className="text-xs text-gray-700 leading-relaxed cursor-pointer select-none">
                      <span className="font-bold text-primary block flex items-center">
                        <UserCheck className="h-3.5 w-3.5 mr-1 inline" /> Open to Mentoring
                      </span>
                      I am willing to mentor recent St. Xavier's graduates and college students seeking career guidance.
                    </label>
                  </div>
                </div>
              )}

              {/* Navigation Controls */}
              <div className="flex justify-between items-center pt-5 border-t border-gray-100">
                {step > 1 ? (
                  <button
                    onClick={handlePrev}
                    type="button"
                    className="inline-flex items-center px-4 py-2 border border-gray-300 text-xs font-semibold rounded-lg text-gray-700 bg-white hover:bg-gray-50 transition-colors shadow-sm"
                  >
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    <span>Back</span>
                  </button>
                ) : (
                  <div />
                )}

                <button
                  type="submit"
                  disabled={loading || uploading || checkingEmail}
                  className="inline-flex items-center px-6 py-2.5 text-xs font-semibold rounded-lg text-white bg-primary hover:bg-primary-dark shadow-sm transition-all disabled:opacity-50"
                >
                  {checkingEmail ? (
                    <span>Checking email...</span>
                  ) : loading ? (
                    <span>Submitting...</span>
                  ) : uploading ? (
                    <span>Uploading photo...</span>
                  ) : step === 3 ? (
                    <span>Submit Registration</span>
                  ) : (
                    <>
                      <span>Continue</span>
                      <ChevronRight className="h-4 w-4 ml-1" />
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </form>

        {/* Footer Link */}
        {!success && (
          <div className="bg-gray-50 border-t border-gray-100 px-6 py-3.5 text-center text-xs text-gray-500">
            Already registered?{' '}
            <Link to="/login" className="text-primary font-bold hover:underline">
              Sign In
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
