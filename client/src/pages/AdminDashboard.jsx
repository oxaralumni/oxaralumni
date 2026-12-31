import React, { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import {
  Users,
  Calendar,
  FileText,
  HelpCircle,
  Check,
  X,
  Shield,
  ShieldAlert,
  Plus,
  BarChart2,
  Image,
  Upload,
  Award,
  GraduationCap,
  Layers,
  Briefcase,
  Trash2,
  KeyRound,
  Copy,
  ArrowLeft,
  Lock,
  Eye,
  XCircle,
  RotateCcw,
  Mail,
  ChevronDown,
  ChevronUp,
  UserX,
  UserCheck,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Pencil,
  Edit
} from 'lucide-react'
import { supabase } from '../supabaseClient'
import { GRADUATION_YEARS } from '../data/formOptions'

export default function AdminDashboard() {
  const [activeModule, setActiveModule] = useState('overview')
  const [pendingAlumni, setPendingAlumni] = useState([])
  const [disapprovedAlumni, setDisapprovedAlumni] = useState([])
  const [queries, setQueries] = useState([])
  const [stats, setStats] = useState({ alumniCount: 0, eventCount: 0, queryCount: 0 })
  const [loading, setLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const [accessDenied, setAccessDenied] = useState(false)
  const [currentUser, setCurrentUser] = useState(null)
  const [adminPasscode, setAdminPasscode] = useState('')
  const [passcodeError, setPasscodeError] = useState('')
  const [passcodeLoading, setPasscodeLoading] = useState(false)
  const [copiedSql, setCopiedSql] = useState(false)
  // Alumni review state
  const [selectedAlumni, setSelectedAlumni] = useState(null)
  const [alumniSubTab, setAlumniSubTab] = useState('pending')
  const [actionLoading, setActionLoading] = useState('')
  const [notifStatus, setNotifStatus] = useState({})
  
  // Form States
  const [eventForm, setEventForm] = useState({ title: '', description: '', event_date: '', location: '', image_url: '' })
  const [newsForm, setNewsForm] = useState({ title: '', category: 'Reunion', content: '', excerpt: '', thumbnail_url: '', pdf_url: '' })
  const [galleryForm, setGalleryForm] = useState({ title: '', image_url: '', category: 'Reunion', year: '', section: 'recent' })
  const [queryReply, setQueryReply] = useState({ id: '', reply: '' })
  
  const [councilForm, setCouncilForm] = useState({ name: '', designation: '', batch: '', email: '', phone: '', linkedin: '', photo_url: '', serial_number: '' })
  const [coordinatorForm, setCoordinatorForm] = useState({ name: '', batch: '', email: '', whatsapp: '', linkedin: '', photo_url: '' })
  const [scholarshipForm, setScholarshipForm] = useState({ title: '', description: '', eligibility: '', amount: '', deadline: '', apply_url: '' })
  const [distinguishedForm, setDistinguishedForm] = useState({ name: '', batch: '', company: '', role: '', achievements: '', photo_url: '' })

  // List States
  const [councilMembers, setCouncilMembers] = useState([])
  const [batchCoordinators, setBatchCoordinators] = useState([])
  const [scholarshipsList, setScholarshipsList] = useState([])
  const [distinguishedList, setDistinguishedList] = useState([])
  const [eventsList, setEventsList] = useState([])
  const [newsList, setNewsList] = useState([])
  const [galleryList, setGalleryList] = useState([])
  const [approvedMembers, setApprovedMembers] = useState([])
  const [approvedSearch, setApprovedSearch] = useState('')
  const [sortField, setSortField] = useState('batch') // 'batch' | 'full_name' | 'email' | 'stream' | 'company' | 'created_at'
  const [sortDirection, setSortDirection] = useState('asc') // 'asc' | 'desc'

  // Edit Modal State
  const [editingItem, setEditingItem] = useState(null) // { type: 'event'|'news'|'gallery'|'council'|'coordinator'|'scholarship'|'distinguished', id: string }
  const [editingForm, setEditingForm] = useState({})
  const [editUploading, setEditUploading] = useState(false)

  const [uploading, setUploading] = useState({ event: false, news: false, gallery: false, council: false, coordinator: false, distinguished: false })

  const handleDragOver = (e) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDrop = (e, type) => {
    e.preventDefault()
    e.stopPropagation()
    const file = e.dataTransfer.files[0]
    if (file) {
      handleImageUpload(file, type)
    }
  }

  const handleFileSelect = (e, type) => {
    const file = e.target.files[0]
    if (file) {
      handleImageUpload(file, type)
    }
  }

  const handleImageUpload = async (file, type) => {
    if (!file.type.startsWith('image/')) {
      alert('Only image files are allowed!')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      alert('File size must be under 2MB!')
      return
    }

    setUploading(prev => ({ ...prev, [type]: true }))
    const fileExt = file.name.split('.').pop()
    const fileName = `${Math.random()}.${fileExt}`

    const { error: uploadError } = await supabase.storage
      .from('gallery')
      .upload(fileName, file)

    if (uploadError) {
      alert(uploadError.message)
      setUploading(prev => ({ ...prev, [type]: false }))
      return
    }

    const { data: { publicUrl } } = supabase.storage
      .from('gallery')
      .getPublicUrl(fileName)

    if (type === 'event') {
      setEventForm(prev => ({ ...prev, image_url: publicUrl }))
    } else if (type === 'news') {
      setNewsForm(prev => ({ ...prev, thumbnail_url: publicUrl }))
    } else if (type === 'gallery') {
      setGalleryForm(prev => ({ ...prev, image_url: publicUrl }))
    } else if (type === 'council') {
      setCouncilForm(prev => ({ ...prev, photo_url: publicUrl }))
    } else if (type === 'coordinator') {
      setCoordinatorForm(prev => ({ ...prev, photo_url: publicUrl }))
    } else if (type === 'distinguished') {
      setDistinguishedForm(prev => ({ ...prev, photo_url: publicUrl }))
    }

    setUploading(prev => ({ ...prev, [type]: false }))
  }

  const fetchCouncilMembers = async () => {
    const { data } = await supabase.from('council_members').select('*').order('serial_number', { ascending: true })
    setCouncilMembers(data || [])
  }
  const fetchBatchCoordinators = async () => {
    const { data } = await supabase.from('batch_coordinators').select('*').order('batch', { ascending: false })
    setBatchCoordinators(data || [])
  }
  const fetchScholarships = async () => {
    const { data } = await supabase.from('scholarships').select('*').order('created_at', { ascending: false })
    setScholarshipsList(data || [])
  }
  const fetchDistinguished = async () => {
    const { data } = await supabase.from('distinguished_alumni').select('*').order('created_at', { ascending: false })
    setDistinguishedList(data || [])
  }
  const fetchEvents = async () => {
    const { data } = await supabase.from('events').select('*').order('event_date', { ascending: false })
    setEventsList(data || [])
  }
  const fetchNews = async () => {
    const { data } = await supabase.from('news').select('*').order('created_at', { ascending: false })
    setNewsList(data || [])
  }
  const fetchGallery = async () => {
    const { data } = await supabase.from('gallery').select('*').order('created_at', { ascending: false })
    setGalleryList(data || [])
  }
  const fetchQueries = async () => {
    const { data } = await supabase.from('queries').select('*, profiles(full_name)').order('created_at', { ascending: false })
    setQueries(data || [])
  }

  const navigate = useNavigate()

  useEffect(() => {
    // Check if user is admin
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        navigate('/login')
        return
      }

      supabase.from('profiles').select('*').eq('id', session.user.id).single()
        .then(({ data }) => {
          setCurrentUser({
            id: session.user.id,
            email: session.user.email || data?.email || '',
            full_name: data?.full_name || session.user.email || 'Alumni Member',
            is_admin: Boolean(data?.is_admin)
          })

          if (data?.is_admin) {
            setIsAdmin(true)
            setAccessDenied(false)
            fetchAdminData()
          } else {
            setIsAdmin(false)
            setAccessDenied(true)
            setLoading(false)
          }
        })
        .catch(() => {
          setIsAdmin(false)
          setAccessDenied(true)
          setLoading(false)
        })
    })
  }, [navigate])

  const handleAdminUnlock = async (e) => {
    e.preventDefault()
    if (!adminPasscode.trim()) {
      setPasscodeError('Please enter the Admin Master Passcode.')
      return
    }

    const validPasscodes = ['OXAR2026', 'oxar2026', 'OXARADMIN', 'oxaradmin', 'ADMIN2026', 'admin2026']
    if (!validPasscodes.includes(adminPasscode.trim())) {
      setPasscodeError('Incorrect passcode. Please check and try again.')
      return
    }

    setPasscodeLoading(true)
    setPasscodeError('')

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ is_admin: true, approved: true })
        .eq('id', currentUser.id)

      if (error) {
        setPasscodeError(error.message)
        setPasscodeLoading(false)
      } else {
        setIsAdmin(true)
        setAccessDenied(false)
        await fetchAdminData()
        setPasscodeLoading(false)
      }
    } catch (err) {
      setPasscodeError('An error occurred while elevating privileges. Please check Supabase connection.')
      setPasscodeLoading(false)
    }
  }

  const loadModuleData = async (mod) => {
    switch (mod) {
      case 'alumni':
        if (approvedMembers.length === 0) {
          const { data: approvedList } = await supabase
            .from('profiles')
            .select('*')
            .eq('approved', true)
            .order('batch', { ascending: true })
          setApprovedMembers(approvedList || [])
        }
        if (disapprovedAlumni.length === 0) {
          try {
            const { data: disapproved } = await supabase
              .from('profiles')
              .select('*')
              .eq('disapproved', true)
              .order('created_at', { ascending: false })
            setDisapprovedAlumni(disapproved || [])
          } catch {
            setDisapprovedAlumni([])
          }
        }
        break
      case 'events':
        fetchEvents()
        break
      case 'news':
        fetchNews()
        break
      case 'gallery':
        fetchGallery()
        break
      case 'queries':
        fetchQueries()
        break
      case 'manage_council':
        fetchCouncilMembers()
        break
      case 'manage_coordinators':
        fetchBatchCoordinators()
        break
      case 'manage_scholarships':
        fetchScholarships()
        break
      case 'manage_distinguished':
        fetchDistinguished()
        break
      default:
        break
    }
  }

  useEffect(() => {
    if (isAdmin && !loading) {
      loadModuleData(activeModule)
    }
  }, [activeModule, isAdmin])

  const fetchAdminData = async () => {
    setLoading(true)
    
    // 1. Pending Alumni count & items
    const { data: alumni, error: alumniErr } = await supabase
      .from('profiles')
      .select('*')
      .or('approved.eq.false,approved.is.null')
      .or('disapproved.is.null,disapproved.eq.false')
      .eq('is_admin', false)
      .order('created_at', { ascending: false })
    if (alumniErr) {
      const { data: alumniAlt } = await supabase
        .from('profiles')
        .select('*')
        .or('approved.eq.false,approved.is.null')
        .eq('is_admin', false)
        .order('created_at', { ascending: false })
      setPendingAlumni(alumniAlt || [])
    } else {
      setPendingAlumni(alumni || [])
    }

    // 2. Stats (fast count queries)
    const { count: totalAlumni } = await supabase.from('profiles').select('*', { count: 'exact', head: true })
    const { count: totalEvents } = await supabase.from('events').select('*', { count: 'exact', head: true })
    const { count: totalQueries } = await supabase.from('queries').select('*', { count: 'exact', head: true }).eq('status', 'pending')

    setStats({
      alumniCount: totalAlumni || 0,
      eventCount: totalEvents || 0,
      queryCount: totalQueries || 0
    })

    setLoading(false)
    loadModuleData(activeModule)
  }

  // Delete Handlers for Events, News, Gallery
  const handleDeleteEvent = async (id) => {
    if (!confirm('Are you sure you want to delete this event?')) return
    const { error } = await supabase.from('events').delete().eq('id', id)
    if (!error) {
      alert('Event deleted successfully!')
      fetchEvents()
      setStats(prev => ({ ...prev, eventCount: Math.max(0, prev.eventCount - 1) }))
    } else {
      alert(error.message)
    }
  }

  const handleDeleteNews = async (id) => {
    if (!confirm('Are you sure you want to delete this news article?')) return
    const { error } = await supabase.from('news').delete().eq('id', id)
    if (!error) {
      alert('News article deleted successfully!')
      fetchNews()
    } else {
      alert(error.message)
    }
  }

  const handleDeleteGallery = async (id) => {
    if (!confirm('Are you sure you want to delete this gallery media?')) return
    const { error } = await supabase.from('gallery').delete().eq('id', id)
    if (!error) {
      alert('Gallery item deleted successfully!')
      fetchGallery()
    } else {
      alert(error.message)
    }
  }

  // Edit Handlers
  const handleStartEdit = (type, item) => {
    setEditingItem({ type, id: item.id })
    setEditingForm({ ...item })
  }

  const handleEditImageUpload = async (file, fieldName = 'photo_url') => {
    if (!file.type.startsWith('image/')) {
      alert('Only image files are allowed!')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      alert('File size must be under 2MB!')
      return
    }

    setEditUploading(true)
    const fileExt = file.name.split('.').pop()
    const fileName = `${Math.random()}.${fileExt}`

    const { error: uploadError } = await supabase.storage
      .from('gallery')
      .upload(fileName, file)

    if (uploadError) {
      alert(uploadError.message)
      setEditUploading(false)
      return
    }

    const { data: { publicUrl } } = supabase.storage
      .from('gallery')
      .getPublicUrl(fileName)

    setEditingForm(prev => ({ ...prev, [fieldName]: publicUrl }))
    setEditUploading(false)
  }

  const handleSaveEdit = async (e) => {
    e.preventDefault()
    if (!editingItem) return

    const { type, id } = editingItem
    let table = ''
    let refreshFn = () => {}

    if (type === 'event') {
      table = 'events'
      refreshFn = fetchEvents
    } else if (type === 'news') {
      table = 'news'
      refreshFn = fetchNews
    } else if (type === 'gallery') {
      table = 'gallery'
      refreshFn = fetchGallery
    } else if (type === 'council') {
      table = 'council_members'
      refreshFn = fetchCouncilMembers
    } else if (type === 'coordinator') {
      table = 'batch_coordinators'
      refreshFn = fetchBatchCoordinators
    } else if (type === 'scholarship') {
      table = 'scholarships'
      refreshFn = fetchScholarships
    } else if (type === 'distinguished') {
      table = 'distinguished_alumni'
      refreshFn = fetchDistinguished
    }

    if (!table) return

    const payload = { ...editingForm }
    delete payload.id

    const { error } = await supabase.from(table).update(payload).eq('id', id)

    if (!error) {
      alert('Updated successfully!')
      setEditingItem(null)
      setEditingForm({})
      refreshFn()
    } else {
      alert(error.message)
    }
  }

  const handleCreateCouncilMember = async (e) => {
    e.preventDefault()
    const { error } = await supabase.from('council_members').insert({
      ...councilForm,
      serial_number: councilForm.serial_number ? parseInt(councilForm.serial_number) : null
    })
    if (!error) {
      alert('Council member added successfully!')
      setCouncilForm({ name: '', designation: '', batch: '', email: '', phone: '', linkedin: '', photo_url: '', serial_number: '' })
      fetchCouncilMembers()
    } else {
      alert(error.message)
    }
  }

  const handleDeleteCouncilMember = async (id) => {
    if (!confirm('Are you sure you want to delete this council member?')) return
    const { error } = await supabase.from('council_members').delete().eq('id', id)
    if (!error) {
      alert('Council member deleted successfully!')
      fetchCouncilMembers()
    } else {
      alert(error.message)
    }
  }

  const handleCreateCoordinator = async (e) => {
    e.preventDefault()
    const { error } = await supabase.from('batch_coordinators').insert(coordinatorForm)
    if (!error) {
      alert('Batch coordinator added successfully!')
      setCoordinatorForm({ name: '', batch: '', email: '', whatsapp: '', linkedin: '', photo_url: '' })
      fetchBatchCoordinators()
    } else {
      alert(error.message)
    }
  }

  const handleDeleteCoordinator = async (id) => {
    if (!confirm('Are you sure you want to delete this coordinator?')) return
    const { error } = await supabase.from('batch_coordinators').delete().eq('id', id)
    if (!error) {
      alert('Batch coordinator deleted successfully!')
      fetchBatchCoordinators()
    } else {
      alert(error.message)
    }
  }

  const handleCreateScholarship = async (e) => {
    e.preventDefault()
    const { error } = await supabase.from('scholarships').insert(scholarshipForm)
    if (!error) {
      alert('Scholarship created successfully!')
      setScholarshipForm({ title: '', description: '', eligibility: '', amount: '', deadline: '', apply_url: '' })
      fetchScholarships()
    } else {
      alert(error.message)
    }
  }

  const handleDeleteScholarship = async (id) => {
    if (!confirm('Are you sure you want to delete this scholarship?')) return
    const { error } = await supabase.from('scholarships').delete().eq('id', id)
    if (!error) {
      alert('Scholarship deleted successfully!')
      fetchScholarships()
    } else {
      alert(error.message)
    }
  }

  const handleCreateDistinguished = async (e) => {
    e.preventDefault()
    const { error } = await supabase.from('distinguished_alumni').insert(distinguishedForm)
    if (!error) {
      alert('Distinguished alumnus added successfully!')
      setDistinguishedForm({ name: '', batch: '', company: '', role: '', achievements: '', photo_url: '' })
      fetchDistinguished()
    } else {
      alert(error.message)
    }
  }

  const handleDeleteDistinguished = async (id) => {
    if (!confirm('Are you sure you want to delete this distinguished alumnus?')) return
    const { error } = await supabase.from('distinguished_alumni').delete().eq('id', id)
    if (!error) {
      alert('Distinguished alumnus deleted successfully!')
      fetchDistinguished()
    } else {
      alert(error.message)
    }
  }


  // Email notifications disabled until custom domain is purchased
  const sendAlumniNotification = async (alum, type) => {
    // Disabled — will be configured with official custom domain
  }





  const handleApproveAlumni = async (alum) => {
    setActionLoading(alum.id)

    // Optimistically move alum to approved list immediately for smooth UI
    const updatedAlum = { ...alum, approved: true, disapproved: false }
    setPendingAlumni(prev => prev.filter(p => p.id !== alum.id))
    setDisapprovedAlumni(prev => prev.filter(p => p.id !== alum.id))
    setApprovedMembers(prev => [...prev.filter(p => p.id !== alum.id), updatedAlum].sort((a, b) => (parseInt(a.batch) || 9999) - (parseInt(b.batch) || 9999)))
    setSelectedAlumni(null)

    // DB update
    let { error } = await supabase
      .from('profiles')
      .update({ approved: true, disapproved: false })
      .eq('id', alum.id)
    
    if (error) {
      const res = await supabase
        .from('profiles')
        .update({ approved: true })
        .eq('id', alum.id)
      error = res.error
    }

    if (!error) {
      sendAlumniNotification(alum, 'approved')
    } else {
      console.error('Approve failed:', error)
      alert(`Database update error: ${error.message}. Fetching latest status.`)
      fetchAdminData()
    }
    setActionLoading('')
  }

  const handleDisapproveAlumni = async (alum) => {
    setActionLoading(alum.id)

    // Optimistically move alum to disapproved list immediately
    const updatedAlum = { ...alum, approved: false, disapproved: true, updated_at: new Date().toISOString() }
    setPendingAlumni(prev => prev.filter(p => p.id !== alum.id))
    setApprovedMembers(prev => prev.filter(p => p.id !== alum.id))
    setDisapprovedAlumni(prev => [updatedAlum, ...prev.filter(p => p.id !== alum.id)])
    setSelectedAlumni(null)

    // DB update
    let { error } = await supabase
      .from('profiles')
      .update({ approved: false, disapproved: true })
      .eq('id', alum.id)
    
    if (!error) {
      sendAlumniNotification(alum, 'disapproved')
    } else {
      console.error('Disapprove failed:', error)
      alert(`Database update error: ${error.message}`)
      fetchAdminData()
    }
    setActionLoading('')
  }

  const handleReReview = async (alum) => {
    setActionLoading(alum.id)

    // Optimistically move alum back to pending list
    const updatedAlum = { ...alum, approved: false, disapproved: false }
    setDisapprovedAlumni(prev => prev.filter(p => p.id !== alum.id))
    setApprovedMembers(prev => prev.filter(p => p.id !== alum.id))
    setPendingAlumni(prev => [updatedAlum, ...prev.filter(p => p.id !== alum.id)])
    setSelectedAlumni(null)

    // DB update
    let { error } = await supabase
      .from('profiles')
      .update({ disapproved: false, approved: false })
      .eq('id', alum.id)
    
    if (error) {
      const res = await supabase
        .from('profiles')
        .update({ approved: false })
        .eq('id', alum.id)
      error = res.error
    }

    if (error) {
      alert(`Re-review update error: ${error.message}`)
      fetchAdminData()
    }
    setActionLoading('')
  }






  const handleCreateEvent = async (e) => {
    e.preventDefault()
    const { error } = await supabase.from('events').insert(eventForm)
    if (!error) {
      alert('Event created successfully!')
      setEventForm({ title: '', description: '', event_date: '', location: '', image_url: '' })
      fetchEvents()
      setStats(prev => ({ ...prev, eventCount: prev.eventCount + 1 }))
    } else {
      alert(error.message)
    }
  }

  const handleCreateNews = async (e) => {
    e.preventDefault()
    const { error } = await supabase.from('news').insert(newsForm)
    if (!error) {
      alert('News published successfully!')
      setNewsForm({ title: '', category: 'Reunion', content: '', excerpt: '', thumbnail_url: '', pdf_url: '' })
      fetchNews()
    } else {
      alert(error.message)
    }
  }

  const handleCreateGallery = async (e) => {
    e.preventDefault()
    const { error } = await supabase.from('gallery').insert(galleryForm)
    if (!error) {
      alert('Gallery item uploaded successfully!')
      setGalleryForm({ title: '', image_url: '', category: 'Reunion', year: '', section: 'recent' })
      fetchGallery()
    } else {
      alert(error.message)
    }
  }

  const handleReplyQuery = async (e) => {
    e.preventDefault()
    const { error } = await supabase.from('queries').update({
      reply: queryReply.reply,
      status: 'resolved'
    }).eq('id', queryReply.id)

    if (!error) {
      alert('Reply sent successfully!')
      setQueryReply({ id: '', reply: '' })
      fetchQueries()
      setStats(prev => ({ ...prev, queryCount: Math.max(0, prev.queryCount - 1) }))
    } else {
      alert(error.message)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center py-28">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-primary"></div>
      </div>
    )
  }

  // Access Denied Authorization Screen with Instant Unlock
  if (accessDenied && !isAdmin) {
    const sqlCommand = `UPDATE profiles SET is_admin = true, approved = true WHERE email = '${currentUser?.email || 'your-email@domain.com'}';`

    return (
      <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full bg-white border border-[#E0E0E0] rounded-2xl shadow-lg p-6 sm:p-8 space-y-6">
          {/* Header */}
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto shadow-xs">
              <ShieldAlert className="h-7 w-7" />
            </div>
            <h2 className="font-heading font-extrabold text-xl text-primary">
              Admin Privileges Required
            </h2>
            <p className="text-xs text-gray-500 leading-relaxed">
              The OXAR Admin Portal is restricted to verified administrators and executive council members.
            </p>
          </div>

          {/* Current Account Details */}
          <div className="p-3.5 bg-gray-50/90 border border-gray-200 rounded-xl space-y-1 text-xs">
            <div className="flex justify-between items-center text-gray-500">
              <span>Signed In As:</span>
              <span className="font-semibold text-gray-800">{currentUser?.full_name || 'Alumni Member'}</span>
            </div>
            <div className="flex justify-between items-center text-gray-500">
              <span>Email:</span>
              <span className="font-mono text-[11px] text-gray-900 font-bold">{currentUser?.email}</span>
            </div>
            <div className="flex justify-between items-center text-gray-500 pt-1 border-t border-gray-200">
              <span>Current Role:</span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-200 text-gray-700">
                Standard Member
              </span>
            </div>
          </div>

          {/* Quick Passcode Unlock Form */}
          <form onSubmit={handleAdminUnlock} className="space-y-3 pt-1">
            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1.5 flex items-center gap-1">
                <KeyRound className="h-3.5 w-3.5 text-secondary" />
                <span>Admin Master Passcode Unlock</span>
              </label>
              <div className="relative">
                <input
                  type="password"
                  placeholder="Enter passcode (e.g. OXAR2026)"
                  value={adminPasscode}
                  onChange={(e) => {
                    setAdminPasscode(e.target.value)
                    setPasscodeError('')
                  }}
                  className="w-full border border-gray-300 bg-white text-[#07131D] placeholder:text-gray-400 font-medium rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-xs shadow-xs"
                />
              </div>
            </div>

            {passcodeError && (
              <p className="text-[11px] text-red-600 font-medium bg-red-50 p-2 rounded-lg border border-red-200">
                {passcodeError}
              </p>
            )}

            <button
              type="submit"
              disabled={passcodeLoading}
              className="w-full py-2.5 bg-primary hover:bg-primary-dark text-white font-bold text-xs rounded-xl shadow-sm transition-all duration-150 flex items-center justify-center space-x-2"
            >
              {passcodeLoading ? (
                <span>Verifying & Elevating...</span>
              ) : (
                <>
                  <Shield className="h-4 w-4 text-secondary" />
                  <span>Unlock Admin Access</span>
                </>
              )}
            </button>
          </form>

          {/* SQL Setup Instruction */}
          <div className="p-3 bg-blue-50/60 border border-blue-200 rounded-xl space-y-2 text-[11px]">
            <div className="flex items-center justify-between">
              <span className="font-bold text-primary flex items-center gap-1">
                <FileText className="h-3.5 w-3.5" /> Supabase SQL Setup
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(sqlCommand)
                  setCopiedSql(true)
                  setTimeout(() => setCopiedSql(false), 2000)
                }}
                className="text-[10px] font-semibold text-primary hover:text-primary-dark flex items-center gap-1 bg-white px-2 py-0.5 rounded border border-blue-200 shadow-2xs"
              >
                {copiedSql ? <Check className="h-3 w-3 text-green-600" /> : <Copy className="h-3 w-3" />}
                <span>{copiedSql ? 'Copied!' : 'Copy SQL'}</span>
              </button>
            </div>
            <p className="text-gray-600 text-[10px] leading-tight font-mono bg-white p-2 rounded border border-blue-100 break-all select-all">
              {sqlCommand}
            </p>
          </div>

          {/* Back Action */}
          <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs">
            <Link
              to="/"
              className="text-gray-500 hover:text-primary font-medium flex items-center gap-1"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Return to Homepage</span>
            </Link>
            <Link
              to="/profile"
              className="text-primary hover:underline font-semibold"
            >
              View My Profile
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-[1550px] mx-auto py-8 sm:py-10 px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row gap-6">
      {/* Sidebar Navigation */}
      <aside className="w-full md:w-72 bg-white border border-[#E0E0E0] rounded-xl p-5 shadow-xs h-fit space-y-1.5 flex-shrink-0">
        <div className="flex items-center space-x-2 text-primary font-heading font-extrabold mb-5 border-b border-gray-100 pb-3">
          <Shield className="h-6 w-6 text-secondary" />
          <span>Admin Portal</span>
        </div>
        <button
          onClick={() => setActiveModule('overview')}
          className={`w-full flex items-center space-x-3 px-4 py-2.5 text-sm font-bold rounded-xl transition-all ${
            activeModule === 'overview' ? 'bg-primary text-white shadow-xs' : 'text-gray-700 hover:bg-gray-50'
          }`}
        >
          <BarChart2 className="h-4.5 w-4.5 flex-shrink-0" />
          <span className="whitespace-nowrap">Overview Stats</span>
        </button>
        <button
          onClick={() => {
            setActiveModule('alumni')
            setAlumniSubTab('pending')
          }}
          className={`w-full flex items-center space-x-3 px-4 py-2.5 text-sm font-bold rounded-xl transition-all ${
            activeModule === 'alumni' && alumniSubTab === 'pending' ? 'bg-primary text-white shadow-xs' : 'text-gray-700 hover:bg-gray-50'
          }`}
        >
          <Users className="h-4.5 w-4.5 flex-shrink-0" />
          <span className="whitespace-nowrap">Approve Alumni ({pendingAlumni.length})</span>
        </button>
        <button
          onClick={() => {
            setActiveModule('alumni')
            setAlumniSubTab('approved')
          }}
          className={`w-full flex items-center space-x-3 px-4 py-2.5 text-sm font-bold rounded-xl transition-all ${
            activeModule === 'alumni' && alumniSubTab === 'approved' ? 'bg-primary text-white shadow-xs' : 'text-gray-700 hover:bg-gray-50'
          }`}
        >
          <UserCheck className="h-4.5 w-4.5 flex-shrink-0" />
          <span className="whitespace-nowrap">Alumnus ({approvedMembers.length})</span>
        </button>
        <button
          onClick={() => setActiveModule('events')}
          className={`w-full flex items-center space-x-3 px-4 py-2.5 text-sm font-bold rounded-xl transition-all ${
            activeModule === 'events' ? 'bg-primary text-white shadow-xs' : 'text-gray-700 hover:bg-gray-50'
          }`}
        >
          <Calendar className="h-4.5 w-4.5 flex-shrink-0" />
          <span className="whitespace-nowrap">Create Event</span>
        </button>
        <button
          onClick={() => setActiveModule('news')}
          className={`w-full flex items-center space-x-3 px-4 py-2.5 text-sm font-bold rounded-xl transition-all ${
            activeModule === 'news' ? 'bg-primary text-white shadow-xs' : 'text-gray-700 hover:bg-gray-50'
          }`}
        >
          <FileText className="h-4.5 w-4.5 flex-shrink-0" />
          <span className="whitespace-nowrap">Publish News</span>
        </button>
        <button
          onClick={() => setActiveModule('gallery')}
          className={`w-full flex items-center space-x-3 px-4 py-2.5 text-sm font-bold rounded-xl transition-all ${
            activeModule === 'gallery' ? 'bg-primary text-white shadow-xs' : 'text-gray-700 hover:bg-gray-50'
          }`}
        >
          <Image className="h-4.5 w-4.5 flex-shrink-0" />
          <span className="whitespace-nowrap">Add Gallery Media</span>
        </button>
        <button
          onClick={() => setActiveModule('queries')}
          className={`w-full flex items-center space-x-3 px-4 py-2.5 text-sm font-bold rounded-xl transition-all ${
            activeModule === 'queries' ? 'bg-primary text-white shadow-xs' : 'text-gray-700 hover:bg-gray-50'
          }`}
        >
          <HelpCircle className="h-4.5 w-4.5 flex-shrink-0" />
          <span className="whitespace-nowrap">User Queries ({queries.filter(q => q.status === 'pending').length})</span>
        </button>
        <button
          onClick={() => setActiveModule('manage_council')}
          className={`w-full flex items-center space-x-3 px-4 py-2.5 text-sm font-bold rounded-xl transition-all ${
            activeModule === 'manage_council' ? 'bg-primary text-white shadow-xs' : 'text-gray-700 hover:bg-gray-50'
          }`}
        >
          <Layers className="h-4.5 w-4.5 flex-shrink-0" />
          <span className="whitespace-nowrap">Manage Council</span>
        </button>
        <button
          onClick={() => setActiveModule('manage_coordinators')}
          className={`w-full flex items-center space-x-3 px-4 py-2.5 text-sm font-bold rounded-xl transition-all ${
            activeModule === 'manage_coordinators' ? 'bg-primary text-white shadow-xs' : 'text-gray-700 hover:bg-gray-50'
          }`}
        >
          <Briefcase className="h-4.5 w-4.5 flex-shrink-0" />
          <span className="whitespace-nowrap">Manage Coordinators</span>
        </button>
        <button
          onClick={() => setActiveModule('manage_scholarships')}
          className={`w-full flex items-center space-x-3 px-4 py-2.5 text-sm font-bold rounded-xl transition-all ${
            activeModule === 'manage_scholarships' ? 'bg-primary text-white shadow-xs' : 'text-gray-700 hover:bg-gray-50'
          }`}
        >
          <GraduationCap className="h-4.5 w-4.5 flex-shrink-0" />
          <span className="whitespace-nowrap">Manage Scholarships</span>
        </button>
        <button
          onClick={() => setActiveModule('manage_distinguished')}
          className={`w-full flex items-center space-x-3 px-4 py-2.5 text-sm font-bold rounded-xl transition-all ${
            activeModule === 'manage_distinguished' ? 'bg-primary text-white shadow-xs' : 'text-gray-700 hover:bg-gray-50'
          }`}
        >
          <Award className="h-4.5 w-4.5 flex-shrink-0" />
          <span className="whitespace-nowrap">Manage Distinguished</span>
        </button>
      </aside>

      {/* Main Panel */}
      <main className="flex-1 bg-white border border-[#E0E0E0] rounded-lg p-8 shadow-sm">
        {/* Module: Overview */}
        {activeModule === 'overview' && (
          <div className="space-y-6">
            <h2 className="font-heading font-bold text-xl text-primary border-b pb-3">Dashboard Overview</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="bg-[#f9f9fd] p-6 rounded-lg border flex flex-col items-center">
                <Users className="h-8 w-8 text-secondary mb-2" />
                <span className="text-2xl font-bold text-primary">{stats.alumniCount}</span>
                <span className="text-xs text-gray-500 uppercase tracking-wider mt-1">Total Profiles</span>
              </div>
              <div className="bg-[#f9f9fd] p-6 rounded-lg border flex flex-col items-center">
                <Calendar className="h-8 w-8 text-secondary mb-2" />
                <span className="text-2xl font-bold text-primary">{stats.eventCount}</span>
                <span className="text-xs text-gray-500 uppercase tracking-wider mt-1">Total Events</span>
              </div>
              <div className="bg-[#f9f9fd] p-6 rounded-lg border flex flex-col items-center">
                <HelpCircle className="h-8 w-8 text-secondary mb-2" />
                <span className="text-2xl font-bold text-primary">{stats.queryCount}</span>
                <span className="text-xs text-gray-500 uppercase tracking-wider mt-1">Pending Queries</span>
              </div>
            </div>
          </div>
        )}

        {/* Profile Detail Modal */}
        {selectedAlumni && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              {/* Modal Header */}
              <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between rounded-t-2xl">
                <div>
                  <h3 className="font-heading font-extrabold text-lg text-primary">{selectedAlumni.full_name}</h3>
                  <p className="text-xs text-gray-400">{selectedAlumni.email}</p>
                </div>
                <button onClick={() => setSelectedAlumni(null)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                  <X className="h-5 w-5 text-gray-500" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-6">
                {/* Status Badge */}
                <div className="flex items-center gap-2">
                  {selectedAlumni.disapproved
                    ? <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-600 border border-red-200"><XCircle className="h-3.5 w-3.5" /> Disapproved</span>
                    : <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-600 border border-amber-200"><ChevronDown className="h-3.5 w-3.5" /> Pending Review</span>
                  }
                  {notifStatus[selectedAlumni.id] === 'sent' && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-green-50 text-green-600 border border-green-200"><Mail className="h-3.5 w-3.5" /> Email Sent</span>
                  )}
                </div>

                {/* Personal Info */}
                <div>
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Personal Information</h4>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      ['Full Name', selectedAlumni.full_name],
                      ['Email', selectedAlumni.email],
                      ['Phone', selectedAlumni.phone],
                      ['Date of Birth', selectedAlumni.dob],
                      ['Gender', selectedAlumni.gender],
                      ['Nationality', selectedAlumni.nationality],
                      ['City', selectedAlumni.city],
                      ['State', selectedAlumni.state],
                      ['Country', selectedAlumni.country],
                    ].map(([label, value]) => value ? (
                      <div key={label} className="bg-gray-50 rounded-lg px-3 py-2">
                        <p className="text-xxs text-gray-400 uppercase tracking-wide">{label}</p>
                        <p className="text-sm font-semibold text-gray-800 break-all">{value}</p>
                      </div>
                    ) : null)}
                  </div>
                </div>

                {/* School Info */}
                <div>
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">School Details</h4>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      ['Batch / Class of', selectedAlumni.batch],
                      ['Stream', selectedAlumni.stream],
                      ['Sub-Stream', selectedAlumni.sub_stream],
                      ['Section', selectedAlumni.section],
                      ['Student ID / Roll', selectedAlumni.student_id],
                      ['House', selectedAlumni.house],
                    ].map(([label, value]) => value ? (
                      <div key={label} className="bg-blue-50 rounded-lg px-3 py-2">
                        <p className="text-xxs text-blue-400 uppercase tracking-wide">{label}</p>
                        <p className="text-sm font-semibold text-blue-900">{value}</p>
                      </div>
                    ) : null)}
                  </div>
                </div>

                {/* Higher Education */}
                {(selectedAlumni.degree || selectedAlumni.major || selectedAlumni.college_name) && (
                  <div>
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Higher Education</h4>
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        ['Degree', selectedAlumni.degree],
                        ['Major / Field', selectedAlumni.major],
                        ['University / College', selectedAlumni.college_name],
                        ['Graduation Year', selectedAlumni.graduation_year],
                      ].map(([label, value]) => value ? (
                        <div key={label} className="bg-purple-50 rounded-lg px-3 py-2">
                          <p className="text-xxs text-purple-400 uppercase tracking-wide">{label}</p>
                          <p className="text-sm font-semibold text-purple-900">{value}</p>
                        </div>
                      ) : null)}
                    </div>
                  </div>
                )}

                {/* Professional */}
                {(selectedAlumni.job_title || selectedAlumni.company) && (
                  <div>
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Professional Details</h4>
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        ['Job Title', selectedAlumni.job_title],
                        ['Company', selectedAlumni.company],
                        ['Industry', selectedAlumni.industry],
                        ['Work City', selectedAlumni.work_city],
                        ['LinkedIn', selectedAlumni.linkedin_url],
                        ['Website', selectedAlumni.personal_website],
                      ].map(([label, value]) => value ? (
                        <div key={label} className="bg-green-50 rounded-lg px-3 py-2">
                          <p className="text-xxs text-green-500 uppercase tracking-wide">{label}</p>
                          <p className="text-sm font-semibold text-green-900 break-all">{value}</p>
                        </div>
                      ) : null)}
                    </div>
                  </div>
                )}

                {/* Verification */}
                <div>
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Verification</h4>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      ['School Verified', selectedAlumni.school_verified ? 'Yes (OCR Passed)' : 'No / Pending Council'],
                      ['DigiLocker Verified', selectedAlumni.digilocker_verified ? 'Yes' : 'No'],
                      ['Roll Number Submitted', selectedAlumni.roll_number_submitted || selectedAlumni.digi_roll],
                    ].map(([label, value]) => value ? (
                      <div key={label} className={`rounded-lg px-3 py-2 ${label === 'School Verified' && selectedAlumni.school_verified ? 'bg-green-50' : 'bg-amber-50'}`}>
                        <p className="text-xxs text-gray-400 uppercase tracking-wide">{label}</p>
                        <p className="text-sm font-semibold text-gray-800">{value}</p>
                      </div>
                    ) : null)}
                  </div>
                </div>

                {/* Additional */}
                {selectedAlumni.bio && (
                  <div>
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Bio / About</h4>
                    <p className="text-sm text-gray-700 bg-gray-50 rounded-lg p-3 leading-relaxed">{selectedAlumni.bio}</p>
                  </div>
                )}

                {/* Registered On */}
                <p className="text-xxs text-gray-400 text-right">
                  Registered: {selectedAlumni.created_at ? new Date(selectedAlumni.created_at).toLocaleString('en-IN') : '—'}
                </p>
              </div>

              {/* Modal Footer Actions */}
              <div className="sticky bottom-0 bg-white border-t border-gray-100 px-6 py-4 flex flex-col sm:flex-row gap-3 rounded-b-2xl">
                {selectedAlumni.disapproved ? (
                  <>
                    <button
                      onClick={() => handleReReview(selectedAlumni)}
                      disabled={actionLoading === selectedAlumni.id}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-sm font-semibold transition-colors disabled:opacity-60"
                    >
                      <RotateCcw className="h-4 w-4" />
                      {actionLoading === selectedAlumni.id ? 'Moving...' : 'Move to Pending for Re-Review'}
                    </button>
                    <button
                      onClick={() => handleApproveAlumni(selectedAlumni)}
                      disabled={actionLoading === selectedAlumni.id}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-semibold transition-colors disabled:opacity-60"
                    >
                      <UserCheck className="h-4 w-4" />
                      {actionLoading === selectedAlumni.id ? 'Approving...' : 'Approve Directly'}
                    </button>
                  </>
                ) : selectedAlumni.approved ? (
                  <>
                    <button
                      onClick={() => handleDisapproveAlumni(selectedAlumni)}
                      disabled={actionLoading === selectedAlumni.id}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-semibold transition-colors disabled:opacity-60"
                    >
                      <UserX className="h-4 w-4" />
                      {actionLoading === selectedAlumni.id ? 'Processing...' : 'Revoke & Disapprove'}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => handleApproveAlumni(selectedAlumni)}
                      disabled={actionLoading === selectedAlumni.id}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-semibold transition-colors disabled:opacity-60"
                    >
                      <UserCheck className="h-4 w-4" />
                      {actionLoading === selectedAlumni.id ? 'Approving...' : 'Approve & Notify'}
                    </button>
                    <button
                      onClick={() => handleDisapproveAlumni(selectedAlumni)}
                      disabled={actionLoading === selectedAlumni.id}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-semibold transition-colors disabled:opacity-60"
                    >
                      <UserX className="h-4 w-4" />
                      {actionLoading === selectedAlumni.id ? 'Processing...' : 'Disapprove & Notify'}
                    </button>
                  </>
                )}
                <button
                  onClick={() => setSelectedAlumni(null)}
                  className="px-4 py-2.5 border border-gray-200 hover:bg-gray-50 text-gray-600 rounded-lg text-sm font-semibold transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Universal Edit Modal */}
        {editingItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between rounded-t-2xl">
                <h3 className="font-heading font-extrabold text-lg text-primary capitalize">
                  Edit {editingItem.type.replace('_', ' ')}
                </h3>
                <button onClick={() => setEditingItem(null)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                  <X className="h-5 w-5 text-gray-500" />
                </button>
              </div>

              <form onSubmit={handleSaveEdit} className="p-6 space-y-4">
                {editingItem.type === 'event' && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Event Title</label>
                      <input type="text" required value={editingForm.title || ''} onChange={(e) => setEditingForm({ ...editingForm, title: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Description</label>
                      <textarea required rows="4" value={editingForm.description || ''} onChange={(e) => setEditingForm({ ...editingForm, description: e.target.value })} className="w-full border border-gray-300 rounded-md p-3 text-sm" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Event Date & Time</label>
                        <input type="datetime-local" required value={editingForm.event_date ? new Date(editingForm.event_date).toISOString().slice(0, 16) : ''} onChange={(e) => setEditingForm({ ...editingForm, event_date: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Location</label>
                        <input type="text" required value={editingForm.location || ''} onChange={(e) => setEditingForm({ ...editingForm, location: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Event Image</label>
                      {editingForm.image_url && (
                        <img src={editingForm.image_url} alt="" className="w-full max-h-36 object-cover rounded-md border mb-2" />
                      )}
                      <input type="file" accept="image/*" onChange={(e) => e.target.files[0] && handleEditImageUpload(e.target.files[0], 'image_url')} className="text-xs" />
                      {editUploading && <p className="text-xxs text-blue-600 font-semibold mt-1">Uploading new image...</p>}
                    </div>
                  </>
                )}

                {editingItem.type === 'news' && (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Article Title</label>
                        <input type="text" required value={editingForm.title || ''} onChange={(e) => setEditingForm({ ...editingForm, title: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Category</label>
                        <select value={editingForm.category || 'Reunion'} onChange={(e) => setEditingForm({ ...editingForm, category: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm bg-white">
                          <option value="Reunion">Reunion</option>
                          <option value="Campus">Campus</option>
                          <option value="Achievement">Achievement</option>
                          <option value="Newsletter">Newsletter</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Short Excerpt</label>
                      <input type="text" required value={editingForm.excerpt || ''} onChange={(e) => setEditingForm({ ...editingForm, excerpt: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Full Content</label>
                      <textarea required rows="4" value={editingForm.content || ''} onChange={(e) => setEditingForm({ ...editingForm, content: e.target.value })} className="w-full border border-gray-300 rounded-md p-3 text-sm" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Thumbnail Image</label>
                        {editingForm.thumbnail_url && (
                          <img src={editingForm.thumbnail_url} alt="" className="w-full max-h-28 object-cover rounded-md border mb-2" />
                        )}
                        <input type="file" accept="image/*" onChange={(e) => e.target.files[0] && handleEditImageUpload(e.target.files[0], 'thumbnail_url')} className="text-xs" />
                        {editUploading && <p className="text-xxs text-blue-600 font-semibold mt-1">Uploading...</p>}
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">PDF Newsletter Link</label>
                        <input type="text" value={editingForm.pdf_url || ''} onChange={(e) => setEditingForm({ ...editingForm, pdf_url: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" />
                      </div>
                    </div>
                  </>
                )}

                {editingItem.type === 'gallery' && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Media Title</label>
                      <input type="text" required value={editingForm.title || ''} onChange={(e) => setEditingForm({ ...editingForm, title: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Category</label>
                        <select value={editingForm.category || 'Reunion'} onChange={(e) => setEditingForm({ ...editingForm, category: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm bg-white">
                          <option value="Reunion">Reunion</option>
                          <option value="Sports">Sports</option>
                          <option value="Campus">Campus</option>
                          <option value="Ceremony">Ceremony</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Year</label>
                        <input type="text" required value={editingForm.year || ''} onChange={(e) => setEditingForm({ ...editingForm, year: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Gallery Section</label>
                      <select value={editingForm.section || 'recent'} onChange={(e) => setEditingForm({ ...editingForm, section: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm bg-white">
                        <option value="recent">Recent Activities</option>
                        <option value="memories_archives">Memories & Archives</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Media File</label>
                      {editingForm.image_url && (
                        <img src={editingForm.image_url} alt="" className="w-full max-h-36 object-cover rounded-md border mb-2" />
                      )}
                      <input type="file" accept="image/*" onChange={(e) => e.target.files[0] && handleEditImageUpload(e.target.files[0], 'image_url')} className="text-xs" />
                      {editUploading && <p className="text-xxs text-blue-600 font-semibold mt-1">Uploading...</p>}
                    </div>
                  </>
                )}

                {editingItem.type === 'council' && (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Full Name</label>
                        <input type="text" required value={editingForm.name || ''} onChange={(e) => setEditingForm({ ...editingForm, name: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Designation</label>
                        <input type="text" value={editingForm.designation || ''} onChange={(e) => setEditingForm({ ...editingForm, designation: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" placeholder="e.g. Member, President (Optional)" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Email Address <span className="text-red-500">*</span></label>
                        <input type="email" required value={editingForm.email || ''} onChange={(e) => setEditingForm({ ...editingForm, email: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" placeholder="e.g. member@example.com" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Graduation Batch <span className="text-red-500">*</span></label>
                        <select
                          required
                          value={editingForm.batch || ''}
                          onChange={(e) => setEditingForm({ ...editingForm, batch: e.target.value })}
                          className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm bg-white"
                        >
                          <option value="">Select Batch (Class of...)</option>
                          {GRADUATION_YEARS.map(year => (
                            <option key={year} value={`Class of ${year}`}>Class of {year}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Phone (Optional)</label>
                        <input type="text" value={editingForm.phone || ''} onChange={(e) => setEditingForm({ ...editingForm, phone: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" placeholder="+91..." />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">LinkedIn Profile URL (Optional)</label>
                        <input type="text" value={editingForm.linkedin || ''} onChange={(e) => setEditingForm({ ...editingForm, linkedin: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" placeholder="https://linkedin.com/in/..." />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Serial Number (For Ordering)</label>
                        <input type="number" value={editingForm.serial_number || ''} onChange={(e) => setEditingForm({ ...editingForm, serial_number: parseInt(e.target.value) || null })} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Photo (Optional)</label>
                      {editingForm.photo_url && (
                        <img src={editingForm.photo_url} alt="" className="w-16 h-16 rounded-full object-cover border mb-2" />
                      )}
                      <input type="file" accept="image/*" onChange={(e) => e.target.files[0] && handleEditImageUpload(e.target.files[0], 'photo_url')} className="text-xs" />
                      {editUploading && <p className="text-xxs text-blue-600 font-semibold mt-1">Uploading photo...</p>}
                    </div>
                  </>
                )}

                {editingItem.type === 'coordinator' && (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Full Name</label>
                        <input type="text" required value={editingForm.name || ''} onChange={(e) => setEditingForm({ ...editingForm, name: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Batch Year</label>
                        <input type="text" required value={editingForm.batch || ''} onChange={(e) => setEditingForm({ ...editingForm, batch: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Email</label>
                        <input type="email" value={editingForm.email || ''} onChange={(e) => setEditingForm({ ...editingForm, email: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">WhatsApp</label>
                        <input type="text" value={editingForm.whatsapp || ''} onChange={(e) => setEditingForm({ ...editingForm, whatsapp: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">LinkedIn</label>
                        <input type="url" value={editingForm.linkedin || ''} onChange={(e) => setEditingForm({ ...editingForm, linkedin: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Photo</label>
                      {editingForm.photo_url && (
                        <img src={editingForm.photo_url} alt="" className="w-16 h-16 rounded-full object-cover border mb-2" />
                      )}
                      <input type="file" accept="image/*" onChange={(e) => e.target.files[0] && handleEditImageUpload(e.target.files[0], 'photo_url')} className="text-xs" />
                      {editUploading && <p className="text-xxs text-blue-600 font-semibold mt-1">Uploading photo...</p>}
                    </div>
                  </>
                )}

                {editingItem.type === 'scholarship' && (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Title</label>
                        <input type="text" required value={editingForm.title || ''} onChange={(e) => setEditingForm({ ...editingForm, title: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Amount</label>
                        <input type="text" value={editingForm.amount || ''} onChange={(e) => setEditingForm({ ...editingForm, amount: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Deadline</label>
                        <input type="text" value={editingForm.deadline || ''} onChange={(e) => setEditingForm({ ...editingForm, deadline: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Apply URL</label>
                        <input type="url" value={editingForm.apply_url || ''} onChange={(e) => setEditingForm({ ...editingForm, apply_url: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Eligibility</label>
                      <input type="text" value={editingForm.eligibility || ''} onChange={(e) => setEditingForm({ ...editingForm, eligibility: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Description</label>
                      <textarea required rows="3" value={editingForm.description || ''} onChange={(e) => setEditingForm({ ...editingForm, description: e.target.value })} className="w-full border border-gray-300 rounded-md p-3 text-sm" />
                    </div>
                  </>
                )}

                {editingItem.type === 'distinguished' && (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Full Name</label>
                        <input type="text" required value={editingForm.name || ''} onChange={(e) => setEditingForm({ ...editingForm, name: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Batch Year</label>
                        <input type="text" required value={editingForm.batch || ''} onChange={(e) => setEditingForm({ ...editingForm, batch: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Role / Job Title</label>
                        <input type="text" value={editingForm.role || ''} onChange={(e) => setEditingForm({ ...editingForm, role: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Company / Org</label>
                        <input type="text" value={editingForm.company || ''} onChange={(e) => setEditingForm({ ...editingForm, company: e.target.value })} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Key Achievements</label>
                      <textarea required rows="2" value={editingForm.achievements || ''} onChange={(e) => setEditingForm({ ...editingForm, achievements: e.target.value })} className="w-full border border-gray-300 rounded-md p-3 text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Photo</label>
                      {editingForm.photo_url && (
                        <img src={editingForm.photo_url} alt="" className="w-16 h-16 rounded-full object-cover border mb-2" />
                      )}
                      <input type="file" accept="image/*" onChange={(e) => e.target.files[0] && handleEditImageUpload(e.target.files[0], 'photo_url')} className="text-xs" />
                      {editUploading && <p className="text-xxs text-blue-600 font-semibold mt-1">Uploading photo...</p>}
                    </div>
                  </>
                )}

                <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                  <button type="button" onClick={() => setEditingItem(null)} className="px-4 py-2 border border-gray-200 text-gray-600 rounded-lg text-xs font-semibold hover:bg-gray-50">
                    Cancel
                  </button>
                  <button type="submit" disabled={editUploading} className="px-5 py-2 bg-primary hover:bg-primary-dark text-white rounded-lg text-xs font-bold shadow-sm disabled:opacity-50">
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Module: Alumni Approvals */}
        {activeModule === 'alumni' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-4">
              <div>
                <h2 className="font-heading font-bold text-2xl text-primary">
                  {alumniSubTab === 'approved' ? 'Alumnus Directory' : 'Alumni Verification Queue'}
                </h2>
                <p className="text-xs text-gray-500 mt-1">
                  {alumniSubTab === 'approved'
                    ? 'Verified members of St. Xavier\'s Rohini Alumni Network sorted by batch.'
                    : 'Review pending applications and manage rejected registrations.'}
                </p>
              </div>

              {/* Sub-tabs — Hidden when viewing Alumnus directory directly */}
              {alumniSubTab !== 'approved' && (
                <div className="inline-flex rounded-xl border border-gray-200 p-1 bg-gray-50 text-xs font-semibold flex-nowrap shadow-2xs">
                  <button
                    onClick={() => setAlumniSubTab('pending')}
                    className={`px-4 py-1.5 rounded-lg flex items-center gap-1.5 transition-all whitespace-nowrap ${alumniSubTab === 'pending' ? 'bg-primary text-white shadow-xs' : 'text-gray-600 hover:text-primary'}`}
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                    Pending Review
                    <span className={`ml-1 px-1.5 py-0.2 rounded-full text-xxs ${alumniSubTab === 'pending' ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-800'}`}>{pendingAlumni.length}</span>
                  </button>
                  <button
                    onClick={() => setAlumniSubTab('disapproved')}
                    className={`px-4 py-1.5 rounded-lg flex items-center gap-1.5 transition-all whitespace-nowrap ${alumniSubTab === 'disapproved' ? 'bg-red-600 text-white shadow-xs' : 'text-gray-600 hover:text-red-600'}`}
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Disapproved
                    <span className={`ml-1 px-1.5 py-0.2 rounded-full text-xxs ${alumniSubTab === 'disapproved' ? 'bg-white/20 text-white' : 'bg-red-100 text-red-800'}`}>{disapprovedAlumni.length}</span>
                  </button>
                </div>
              )}
            </div>

            {/* PENDING TAB */}
            {alumniSubTab === 'pending' && (
              pendingAlumni.length === 0 ? (
                <div className="text-center py-16 text-gray-400">
                  <UserCheck className="h-12 w-12 mx-auto mb-3 opacity-30" />
                  <p className="text-sm font-semibold text-gray-600">No pending registrations</p>
                  <p className="text-xs text-gray-400 mt-1">All registered alumni have been reviewed and approved.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingAlumni.map((alum, idx) => (
                    <div key={alum.id} className="border border-gray-200 hover:border-primary/40 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-white transition-all hover:shadow-sm">
                      {/* Serial */}
                      <div className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold flex-shrink-0">
                        {idx + 1}
                      </div>
                      {/* Info */}
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-heading font-bold text-sm text-primary">{alum.full_name}</h4>
                          {alum.stream && (
                            <span className="px-2 py-0.5 bg-amber-50 border border-amber-200 text-amber-700 rounded text-xxs font-medium">
                              {alum.stream}{alum.sub_stream ? ` · ${alum.sub_stream}` : ''}
                            </span>
                          )}
                          {alum.school_verified && (
                            <span className="px-2 py-0.5 bg-green-50 border border-green-200 text-green-700 rounded text-xxs font-medium">✓ OCR Verified</span>
                          )}
                        </div>
                        <p className="text-xs text-gray-500">
                          Class of <span className="font-semibold text-primary">{alum.batch}</span>
                          {alum.email && <span className="ml-2 text-gray-400">· {alum.email}</span>}
                          {alum.student_id && <span className="ml-2 text-gray-400">· ID: {alum.student_id}</span>}
                        </p>
                        {(alum.job_title || alum.company) && (
                          <p className="text-xxs text-gray-400">{alum.job_title}{alum.company ? ` at ${alum.company}` : ''}</p>
                        )}
                        {notifStatus[alum.id] && (
                          <span className="inline-flex items-center gap-1 text-xxs text-green-600">
                            <Mail className="h-3 w-3" />
                            {notifStatus[alum.id] === 'sending' ? 'Sending email...' : 'Email sent'}
                          </span>
                        )}
                      </div>
                      {/* Actions */}
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <button
                          onClick={() => setSelectedAlumni(alum)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 hover:border-primary text-gray-600 hover:text-primary rounded-lg text-xs font-semibold transition-colors"
                        >
                          <Eye className="h-3.5 w-3.5" /> View Profile
                        </button>
                        <button
                          onClick={() => handleApproveAlumni(alum)}
                          disabled={actionLoading === alum.id}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs font-semibold transition-colors disabled:opacity-60"
                        >
                          <Check className="h-3.5 w-3.5" />
                          {actionLoading === alum.id ? '...' : 'Approve'}
                        </button>
                        <button
                          onClick={() => handleDisapproveAlumni(alum)}
                          disabled={actionLoading === alum.id}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-lg text-xs font-semibold transition-colors disabled:opacity-60"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          {actionLoading === alum.id ? '...' : 'Disapprove'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}

            {/* APPROVED MEMBERS TAB (Sorted in Ascending Order by Batch) */}
            {alumniSubTab === 'approved' && (
              <div className="space-y-4">
                {/* Search / Filter & Sort Controls for Approved Members */}
                <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-gray-50 p-3 rounded-xl border border-gray-200">
                  <input
                    type="text"
                    placeholder="Search approved members by name, email, batch, company..."
                    value={approvedSearch}
                    onChange={(e) => setApprovedSearch(e.target.value)}
                    className="w-full sm:w-80 bg-white border border-gray-300 rounded-lg px-3 py-1.5 text-xs outline-none focus:ring-1 focus:ring-primary shadow-2xs"
                  />
                  
                  {/* Sort Selector Dropdown + Direction Toggle */}
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-gray-500 font-medium whitespace-nowrap">Sort by:</span>
                    <select
                      value={sortField}
                      onChange={(e) => setSortField(e.target.value)}
                      className="bg-white border border-gray-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-primary outline-none focus:ring-1 focus:ring-primary shadow-2xs"
                    >
                      <option value="batch">Graduation Batch (Class of)</option>
                      <option value="full_name">Full Name</option>
                      <option value="email">Email Address</option>
                      <option value="stream">Stream / Major</option>
                      <option value="company">Company / Role</option>
                    </select>

                    <button
                      onClick={() => setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc')}
                      className="p-1.5 bg-white border border-gray-300 hover:border-primary text-primary rounded-lg text-xs font-bold transition-all shadow-2xs flex items-center gap-1 px-2"
                      title={`Toggle sort direction (Currently ${sortDirection === 'asc' ? 'Ascending' : 'Descending'})`}
                    >
                      {sortDirection === 'asc' ? <ArrowUp className="h-3.5 w-3.5" /> : <ArrowDown className="h-3.5 w-3.5" />}
                      <span className="uppercase text-[10px]">{sortDirection}</span>
                    </button>
                  </div>
                </div>

                {approvedMembers.length === 0 ? (
                  <div className="text-center py-16 text-gray-400">
                    <Users className="h-12 w-12 mx-auto mb-3 opacity-30" />
                    <p className="text-sm font-semibold text-gray-600">No approved members found</p>
                    <p className="text-xs text-gray-400 mt-1">Approve pending applications to populate this directory.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-gray-200 rounded-xl shadow-xs bg-white">
                    <table className="min-w-full divide-y divide-gray-200 text-xs">
                      <thead className="bg-gray-50/80 select-none">
                        <tr>
                          <th scope="col" className="px-3 py-3 text-left font-bold text-gray-500 uppercase tracking-wider w-10">#</th>
                          
                          {/* Interactive Sortable Column Headers */}
                          {[
                            { key: 'batch', label: 'Batch' },
                            { key: 'full_name', label: 'Full Name' },
                            { key: 'email', label: 'Contact & Email' },
                            { key: 'stream', label: 'Stream & Degree' },
                            { key: 'company', label: 'Company / Role' }
                          ].map(col => {
                            const isSorted = sortField === col.key
                            return (
                              <th
                                key={col.key}
                                scope="col"
                                onClick={() => {
                                  if (sortField === col.key) {
                                    setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc')
                                  } else {
                                    setSortField(col.key)
                                    setSortDirection('asc')
                                  }
                                }}
                                className={`px-4 py-3 text-left font-bold uppercase tracking-wider cursor-pointer transition-colors hover:bg-gray-100/70 ${isSorted ? 'text-primary' : 'text-gray-500'}`}
                              >
                                <div className="flex items-center gap-1.5">
                                  <span>{col.label}</span>
                                  {isSorted ? (
                                    sortDirection === 'asc' ? <ArrowUp className="h-3 w-3 text-primary" /> : <ArrowDown className="h-3 w-3 text-primary" />
                                  ) : (
                                    <ArrowUpDown className="h-3 w-3 text-gray-300" />
                                  )}
                                </div>
                              </th>
                            )
                          })}

                          <th scope="col" className="px-4 py-3 text-right font-bold text-gray-500 uppercase tracking-wider">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 bg-white">
                        {approvedMembers
                          .filter(m => {
                            if (!approvedSearch.trim()) return true
                            const q = approvedSearch.toLowerCase()
                            return (
                              (m.full_name && m.full_name.toLowerCase().includes(q)) ||
                              (m.email && m.email.toLowerCase().includes(q)) ||
                              (m.batch && String(m.batch).toLowerCase().includes(q)) ||
                              (m.company && m.company.toLowerCase().includes(q)) ||
                              (m.job_title && m.job_title.toLowerCase().includes(q)) ||
                              (m.stream && m.stream.toLowerCase().includes(q))
                            )
                          })
                          .sort((a, b) => {
                            let valA, valB

                            if (sortField === 'batch') {
                              valA = parseInt(a.batch) || 9999
                              valB = parseInt(b.batch) || 9999
                            } else if (sortField === 'full_name') {
                              valA = (a.full_name || '').toLowerCase()
                              valB = (b.full_name || '').toLowerCase()
                            } else if (sortField === 'email') {
                              valA = (a.email || '').toLowerCase()
                              valB = (b.email || '').toLowerCase()
                            } else if (sortField === 'stream') {
                              valA = (a.stream || '').toLowerCase()
                              valB = (b.stream || '').toLowerCase()
                            } else if (sortField === 'company') {
                              valA = (a.company || a.job_title || '').toLowerCase()
                              valB = (b.company || b.job_title || '').toLowerCase()
                            } else {
                              valA = a[sortField] || ''
                              valB = b[sortField] || ''
                            }

                            let primaryComparison = 0
                            if (valA < valB) primaryComparison = -1
                            if (valA > valB) primaryComparison = 1
                            if (sortDirection === 'desc') primaryComparison *= -1

                            // Secondary multi-attribute tie-breaker sort: by graduation batch ascending
                            if (primaryComparison === 0 && sortField !== 'batch') {
                              const batchA = parseInt(a.batch) || 9999
                              const batchB = parseInt(b.batch) || 9999
                              return batchA - batchB
                            }

                            return primaryComparison
                          })
                          .map((alum, idx) => (
                            <tr key={alum.id} className="hover:bg-gray-50/80 transition-colors">
                              {/* Index */}
                              <td className="px-3 py-3 font-semibold text-gray-400 whitespace-nowrap">
                                {idx + 1}
                              </td>

                              {/* Batch */}
                              <td className="px-3 py-3 whitespace-nowrap">
                                <span className="px-2 py-0.5 bg-primary text-white rounded font-bold text-[11px] font-mono">
                                  {alum.batch ? `Class of ${alum.batch}` : 'N/A'}
                                </span>
                              </td>

                              {/* Full Name */}
                              <td className="px-4 py-3 font-semibold text-gray-900 whitespace-nowrap">
                                {alum.full_name}
                              </td>

                              {/* Email & Contact */}
                              <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                                <div className="font-medium text-gray-800">{alum.email || '—'}</div>
                                {alum.phone && <div className="text-xxs text-gray-400">{alum.phone}</div>}
                              </td>

                              {/* Stream & Degree */}
                              <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                                <div>{alum.stream || '—'}</div>
                                {alum.degree && (
                                  <div className="text-xxs text-gray-400">{alum.degree} {alum.major ? `(${alum.major})` : ''}</div>
                                )}
                              </td>

                              {/* Company / Role */}
                              <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                                <div className="font-medium text-gray-800">{alum.company || '—'}</div>
                                {alum.job_title && <div className="text-xxs text-gray-400">{alum.job_title}</div>}
                              </td>

                              {/* Actions */}
                              <td className="px-4 py-3 text-right whitespace-nowrap">
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    onClick={() => setSelectedAlumni(alum)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 rounded-md text-[11px] font-semibold transition-colors"
                                  >
                                    <Eye className="h-3 w-3" /> View
                                  </button>
                                  <button
                                    onClick={() => handleDisapproveAlumni(alum)}
                                    disabled={actionLoading === alum.id}
                                    className="inline-flex items-center gap-1 px-2 py-1 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-md text-[11px] font-semibold transition-colors disabled:opacity-60"
                                    title="Revoke approval and move to disapproved"
                                  >
                                    <UserX className="h-3 w-3" /> Revoke
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* DISAPPROVED TAB */}
            {alumniSubTab === 'disapproved' && (
              disapprovedAlumni.length === 0 ? (
                <div className="text-center py-16 text-gray-400">
                  <XCircle className="h-12 w-12 mx-auto mb-3 opacity-30" />
                  <p className="text-sm font-semibold text-gray-600">No disapproved alumni</p>
                  <p className="text-xs text-gray-400 mt-1">Disapproved registrations will appear here for re-review.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {disapprovedAlumni.map((alum, idx) => (
                    <div key={alum.id} className="border border-red-100 hover:border-red-300 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-red-50/30 transition-all">
                      {/* Serial */}
                      <div className="w-7 h-7 rounded-full bg-red-100 text-red-600 flex items-center justify-center text-xs font-bold flex-shrink-0">
                        {idx + 1}
                      </div>
                      {/* Info */}
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-heading font-bold text-sm text-gray-800">{alum.full_name}</h4>
                          <span className="px-2 py-0.5 bg-red-100 text-red-600 border border-red-200 rounded text-xxs font-medium">Disapproved</span>
                        </div>
                        <p className="text-xs text-gray-500">
                          Class of <span className="font-semibold">{alum.batch}</span>
                          {alum.email && <span className="ml-2 text-gray-400">· {alum.email}</span>}
                        </p>
                        {alum.updated_at && (
                          <p className="text-xxs text-gray-400">Decision: {new Date(alum.updated_at).toLocaleDateString('en-IN')}</p>
                        )}
                        {notifStatus[alum.id] && (
                          <span className="inline-flex items-center gap-1 text-xxs text-green-600">
                            <Mail className="h-3 w-3" />
                            {notifStatus[alum.id] === 'sending' ? 'Sending email...' : 'Email sent'}
                          </span>
                        )}
                      </div>
                      {/* Actions */}
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <button
                          onClick={() => setSelectedAlumni(alum)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 hover:border-primary text-gray-600 hover:text-primary rounded-lg text-xs font-semibold transition-colors"
                        >
                          <Eye className="h-3.5 w-3.5" /> View
                        </button>
                        <button
                          onClick={() => handleReReview(alum)}
                          disabled={actionLoading === alum.id}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-xs font-semibold transition-colors disabled:opacity-60"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          {actionLoading === alum.id ? '...' : 'Re-Review'}
                        </button>
                        <button
                          onClick={() => handleApproveAlumni(alum)}
                          disabled={actionLoading === alum.id}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs font-semibold transition-colors disabled:opacity-60"
                        >
                          <Check className="h-3.5 w-3.5" />
                          {actionLoading === alum.id ? '...' : 'Approve'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}
          </div>
        )}





        {/* Module: Create & Manage Events */}
        {activeModule === 'events' && (
          <div className="space-y-8">
            <form onSubmit={handleCreateEvent} className="space-y-4">
              <h2 className="font-heading font-bold text-xl text-primary border-b pb-3">Create Upcoming Event</h2>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Event Title</label>
                <input
                  type="text"
                  required
                  value={eventForm.title}
                  onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 outline-none text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Description</label>
                <textarea
                  required
                  value={eventForm.description}
                  onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                  rows="4"
                  className="w-full border border-gray-300 rounded-md p-3 outline-none text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Event Date & Time</label>
                  <input
                    type="datetime-local"
                    required
                    value={eventForm.event_date}
                    onChange={(e) => setEventForm({ ...eventForm, event_date: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 outline-none text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Location</label>
                  <input
                    type="text"
                    required
                    value={eventForm.location}
                    onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 outline-none text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-2">Event Image (Drag & Drop or Click to Select)</label>
                <label
                  htmlFor="event-image-upload"
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, 'event')}
                  className="mt-1 flex flex-col justify-center items-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md bg-gray-50 hover:bg-gray-100 transition-colors cursor-pointer block"
                >
                  {eventForm.image_url ? (
                    <div className="text-center space-y-2 pointer-events-none">
                      <img src={eventForm.image_url} alt="Event Preview" className="w-full max-h-48 object-cover rounded-md border mx-auto" />
                      <p className="text-xxs text-green-600 font-semibold">Upload complete! Click to change.</p>
                    </div>
                  ) : (
                    <div className="space-y-2 text-center pointer-events-none">
                      <Upload className="mx-auto h-10 w-10 text-gray-400" />
                      <p className="text-xs text-gray-500">Drag & drop your picture here, or click to upload</p>
                      <p className="text-xxs text-gray-400">PNG, JPG, JPEG under 2MB</p>
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileSelect(e, 'event')}
                    className="hidden"
                    id="event-image-upload"
                  />
                </label>
              </div>
              <button type="submit" className="inline-flex items-center px-4 py-2 bg-primary hover:bg-primary-dark text-white rounded-md text-sm font-semibold">
                <Plus className="h-4 w-4 mr-2" />
                <span>Create Event</span>
              </button>
            </form>

            <div className="border-t border-gray-100 pt-6 space-y-4">
              <h3 className="font-heading font-bold text-sm text-primary">Existing Posted Events</h3>
              {eventsList.length === 0 ? (
                <p className="text-xs text-gray-500">No events posted in database yet.</p>
              ) : (
                <div className="space-y-3">
                  {eventsList.map((ev) => (
                    <div key={ev.id} className="flex flex-col sm:flex-row justify-between items-start sm:items-center border border-gray-100 p-4 rounded-xl gap-4 hover:border-gray-200 transition-all bg-white shadow-2xs">
                      <div className="flex items-center space-x-3 min-w-0">
                        {ev.image_url ? (
                          <img src={ev.image_url} alt="" className="w-14 h-14 rounded-lg object-cover border border-gray-100 flex-shrink-0" />
                        ) : (
                          <div className="w-14 h-14 rounded-lg bg-gray-100 flex items-center justify-center text-gray-400 flex-shrink-0">
                            <Calendar className="h-6 w-6" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <h4 className="font-heading font-bold text-sm text-primary truncate">{ev.title}</h4>
                          <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{ev.description}</p>
                          <p className="text-xxs text-secondary font-medium mt-1">
                            {new Date(ev.event_date).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })} · {ev.location}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0 self-end sm:self-center">
                        <button
                          onClick={() => handleStartEdit('event', ev)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-xs font-semibold transition-colors"
                        >
                          <Pencil className="h-3.5 w-3.5" /> Edit
                        </button>
                        <button
                          onClick={() => handleDeleteEvent(ev.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-xs font-semibold transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Module: Publish News */}
        {activeModule === 'news' && (
          <div className="space-y-8">
            <form onSubmit={handleCreateNews} className="space-y-4">
              <h2 className="font-heading font-bold text-xl text-primary border-b pb-3">Publish News Article / Newsletter</h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Article Title</label>
                  <input
                    type="text"
                    required
                    value={newsForm.title}
                    onChange={(e) => setNewsForm({ ...newsForm, title: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Category</label>
                  <select
                    value={newsForm.category}
                    onChange={(e) => setNewsForm({ ...newsForm, category: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 outline-none text-sm bg-white"
                  >
                    <option value="Reunion">Reunion</option>
                    <option value="Campus">Campus</option>
                    <option value="Achievement">Achievement</option>
                    <option value="Newsletter">Newsletter</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Short Excerpt (Grid Summary)</label>
                <input
                  type="text"
                  required
                  value={newsForm.excerpt}
                  onChange={(e) => setNewsForm({ ...newsForm, excerpt: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 outline-none text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Full Article Content</label>
                <textarea
                  required
                  value={newsForm.content}
                  onChange={(e) => setNewsForm({ ...newsForm, content: e.target.value })}
                  rows="4"
                  className="w-full border border-gray-300 rounded-md p-3 outline-none text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-2">Thumbnail Image (Drag & Drop or Click to Select)</label>
                  <label
                    htmlFor="news-image-upload"
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDrop(e, 'news')}
                    className="mt-1 flex flex-col justify-center items-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md bg-gray-50 hover:bg-gray-100 transition-colors cursor-pointer block"
                  >
                    {newsForm.thumbnail_url ? (
                      <div className="text-center space-y-2 pointer-events-none">
                        <img src={newsForm.thumbnail_url} alt="News Preview" className="w-full max-h-48 object-cover rounded-md border mx-auto" />
                        <p className="text-xxs text-green-600 font-semibold">Upload complete! Click to change.</p>
                      </div>
                    ) : (
                      <div className="space-y-2 text-center pointer-events-none">
                        <Upload className="mx-auto h-10 w-10 text-gray-400" />
                        <p className="text-xs text-gray-500">Drag & drop your picture here, or click to upload</p>
                        <p className="text-xxs text-gray-400">PNG, JPG, JPEG under 2MB</p>
                      </div>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFileSelect(e, 'news')}
                      className="hidden"
                      id="news-image-upload"
                    />
                  </label>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">PDF Newsletter Link (Optional)</label>
                  <input
                    type="text"
                    value={newsForm.pdf_url}
                    onChange={(e) => setNewsForm({ ...newsForm, pdf_url: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 outline-none text-sm"
                  />
                </div>
              </div>
              <button type="submit" className="inline-flex items-center px-4 py-2 bg-primary hover:bg-primary-dark text-white rounded-md text-sm font-semibold">
                <Plus className="h-4 w-4 mr-2" />
                <span>Publish News</span>
              </button>
            </form>

            <div className="border-t border-gray-100 pt-6 space-y-4">
              <h3 className="font-heading font-bold text-sm text-primary">Existing Published News & Articles</h3>
              {newsList.length === 0 ? (
                <p className="text-xs text-gray-500">No news articles published in database yet.</p>
              ) : (
                <div className="space-y-3">
                  {newsList.map((n) => (
                    <div key={n.id} className="flex flex-col sm:flex-row justify-between items-start sm:items-center border border-gray-100 p-4 rounded-xl gap-4 hover:border-gray-200 transition-all bg-white shadow-2xs">
                      <div className="flex items-center space-x-3 min-w-0">
                        {n.thumbnail_url ? (
                          <img src={n.thumbnail_url} alt="" className="w-14 h-14 rounded-lg object-cover border border-gray-100 flex-shrink-0" />
                        ) : (
                          <div className="w-14 h-14 rounded-lg bg-gray-100 flex items-center justify-center text-gray-400 flex-shrink-0">
                            <FileText className="h-6 w-6" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="font-heading font-bold text-sm text-primary truncate">{n.title}</h4>
                            <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-xxs font-semibold flex-shrink-0">{n.category}</span>
                          </div>
                          <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{n.excerpt}</p>
                          <p className="text-xxs text-gray-400 mt-1">
                            Published: {new Date(n.created_at).toLocaleDateString()} {n.pdf_url && '· Has PDF link'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0 self-end sm:self-center">
                        <button
                          onClick={() => handleStartEdit('news', n)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-xs font-semibold transition-colors"
                        >
                          <Pencil className="h-3.5 w-3.5" /> Edit
                        </button>
                        <button
                          onClick={() => handleDeleteNews(n.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-xs font-semibold transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Module: Add Gallery */}
        {activeModule === 'gallery' && (
          <div className="space-y-8">
            <form onSubmit={handleCreateGallery} className="space-y-4">
              <h2 className="font-heading font-bold text-xl text-primary border-b pb-3">Add Gallery Photo / Video</h2>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Media Title</label>
                <input
                  type="text"
                  required
                  value={galleryForm.title}
                  onChange={(e) => setGalleryForm({ ...galleryForm, title: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 outline-none text-sm"
                />
              </div>
              <div className="grid grid-cols-3 gap-4 items-end">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-gray-600 mb-2">Image / Media File (Drag & Drop or Click to Select)</label>
                  <label
                    htmlFor="gallery-image-upload"
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDrop(e, 'gallery')}
                    className="mt-1 flex flex-col justify-center items-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md bg-gray-50 hover:bg-gray-100 transition-colors cursor-pointer block"
                  >
                    {galleryForm.image_url ? (
                      <div className="text-center space-y-2 pointer-events-none">
                        <img src={galleryForm.image_url} alt="Gallery Preview" className="w-full max-h-48 object-cover rounded-md border mx-auto" />
                        <p className="text-xxs text-green-600 font-semibold">Upload complete! Click to change.</p>
                      </div>
                    ) : (
                      <div className="space-y-2 text-center pointer-events-none">
                        <Upload className="mx-auto h-10 w-10 text-gray-400" />
                        <p className="text-xs text-gray-500">Drag & drop your picture here, or click to upload</p>
                        <p className="text-xxs text-gray-400">PNG, JPG, JPEG under 2MB</p>
                      </div>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFileSelect(e, 'gallery')}
                      className="hidden"
                      id="gallery-image-upload"
                    />
                  </label>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Year</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 2024"
                    value={galleryForm.year}
                    onChange={(e) => setGalleryForm({ ...galleryForm, year: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 outline-none text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Category</label>
                  <select
                    value={galleryForm.category}
                    onChange={(e) => setGalleryForm({ ...galleryForm, category: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 outline-none text-sm bg-white"
                  >
                    <option value="Reunion">Reunion</option>
                    <option value="Sports">Sports</option>
                    <option value="Campus">Campus</option>
                    <option value="Ceremony">Ceremony</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Gallery Section</label>
                  <select
                    value={galleryForm.section}
                    onChange={(e) => setGalleryForm({ ...galleryForm, section: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 outline-none text-sm bg-white"
                  >
                    <option value="recent">Recent Activities</option>
                    <option value="memories_archives">Memories & Archives</option>
                  </select>
                </div>
              </div>
              <button type="submit" className="inline-flex items-center px-4 py-2 bg-primary hover:bg-primary-dark text-white rounded-md text-sm font-semibold">
                <Plus className="h-4 w-4 mr-2" />
                <span>Add Media</span>
              </button>
            </form>

            <div className="border-t border-gray-100 pt-6 space-y-4">
              <h3 className="font-heading font-bold text-sm text-primary">Existing Gallery Items</h3>
              {galleryList.length === 0 ? (
                <p className="text-xs text-gray-500">No gallery media uploaded in database yet.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {galleryList.map((g) => (
                    <div key={g.id} className="border border-gray-100 rounded-xl overflow-hidden bg-white shadow-2xs flex flex-col justify-between">
                      <div>
                        <img src={g.image_url} alt={g.title} className="w-full h-36 object-cover border-b border-gray-100" />
                        <div className="p-3">
                          <h4 className="font-heading font-bold text-xs text-primary truncate">{g.title}</h4>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="px-2 py-0.5 bg-gray-100 text-gray-700 rounded text-xxs font-semibold">{g.category}</span>
                            <span className="text-xxs text-gray-400">{g.year} · {g.section}</span>
                          </div>
                        </div>
                      </div>
                      <div className="p-3 pt-0 flex items-center justify-end gap-2 border-t border-gray-50">
                        <button
                          onClick={() => handleStartEdit('gallery', g)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-md text-[11px] font-semibold transition-colors"
                        >
                          <Pencil className="h-3 w-3" /> Edit
                        </button>
                        <button
                          onClick={() => handleDeleteGallery(g.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-50 hover:bg-red-100 text-red-600 rounded-md text-[11px] font-semibold transition-colors"
                        >
                          <Trash2 className="h-3 w-3" /> Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Module: User Queries */}
        {activeModule === 'queries' && (
          <div className="space-y-6">
            <h2 className="font-heading font-bold text-xl text-primary border-b pb-3">User Support Queries</h2>
            {queries.length === 0 ? (
              <p className="text-sm text-gray-500">No support queries found.</p>
            ) : (
              <div className="space-y-6">
                {queries.map((q) => (
                  <div key={q.id} className="border border-gray-200 rounded-lg p-5 space-y-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className={`inline-block px-2 py-0.5 rounded text-xxs font-semibold uppercase ${
                          q.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'
                        }`}>
                          {q.status}
                        </span>
                        <h4 className="font-heading font-bold text-sm text-primary mt-1">{q.subject}</h4>
                        <p className="text-xxs text-gray-400">From: {q.profiles?.full_name || 'Alumni Member'} | {new Date(q.created_at).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <p className="font-body text-xs text-gray-600 leading-relaxed bg-gray-50 p-3 rounded-md">{q.message}</p>
                    
                    {q.reply ? (
                      <div className="bg-red-50 border border-red-100 p-3 rounded-md">
                        <span className="text-xxs font-bold text-primary block mb-1">Official Reply:</span>
                        <p className="font-body text-xs text-red-800">{q.reply}</p>
                      </div>
                    ) : (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault()
                          handleReplyQuery()
                        }}
                        className="flex gap-2"
                      >
                        <input
                          type="text"
                          required
                          placeholder="Type your official reply..."
                          value={queryReply.id === q.id ? queryReply.reply : ''}
                          onChange={(e) => setQueryReply({ id: q.id, reply: e.target.value })}
                          className="flex-grow border border-gray-300 rounded-md px-3 py-1 outline-none text-xs"
                        />
                        <button type="submit" onClick={() => setQueryReply({ ...queryReply, id: q.id })} className="bg-primary hover:bg-primary-dark text-white rounded-md px-4 py-1 text-xs font-semibold flex items-center">
                          <Check className="h-3 w-3 mr-1" />
                          <span>Send Reply</span>
                        </button>
                      </form>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Module: Manage Council */}
        {activeModule === 'manage_council' && (
          <div className="space-y-6">
            <h2 className="font-heading font-bold text-xl text-primary border-b pb-3">Manage Council Members</h2>
            <form onSubmit={handleCreateCouncilMember} className="space-y-4">
              <h3 className="font-heading font-bold text-sm text-secondary">Add New Council Member</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Full Name <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    required
                    value={councilForm.name}
                    onChange={(e) => setCouncilForm({ ...councilForm, name: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 outline-none text-sm"
                    placeholder="e.g. Priya Nair"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Designation (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. President, Secretary"
                    value={councilForm.designation}
                    onChange={(e) => setCouncilForm({ ...councilForm, designation: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 outline-none text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Email Address <span className="text-red-500">*</span></label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. priya.nair@example.com"
                    value={councilForm.email}
                    onChange={(e) => setCouncilForm({ ...councilForm, email: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Graduation Batch <span className="text-red-500">*</span></label>
                  <select
                    required
                    value={councilForm.batch}
                    onChange={(e) => setCouncilForm({ ...councilForm, batch: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 outline-none text-sm bg-white"
                  >
                    <option value="">Select Batch (Class of...)</option>
                    {GRADUATION_YEARS.map(year => (
                      <option key={year} value={`Class of ${year}`}>Class of {year}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Phone (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. +91 87654 32109"
                    value={councilForm.phone}
                    onChange={(e) => setCouncilForm({ ...councilForm, phone: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">LinkedIn Profile URL (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. https://linkedin.com/in/..."
                    value={councilForm.linkedin}
                    onChange={(e) => setCouncilForm({ ...councilForm, linkedin: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Serial Number (For Ordering)</label>
                  <input
                    type="number"
                    placeholder="e.g. 1"
                    value={councilForm.serial_number}
                    onChange={(e) => setCouncilForm({ ...councilForm, serial_number: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 outline-none text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-2">Member Photo (Drag & Drop or Click to Select)</label>
                <label
                  htmlFor="council-image-upload"
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, 'council')}
                  className="mt-1 flex flex-col justify-center items-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md bg-gray-50 hover:bg-gray-100 transition-colors cursor-pointer block"
                >
                  {uploading.council ? (
                    <div className="text-center space-y-2 pointer-events-none">
                      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-primary mx-auto"></div>
                      <p className="text-xxs text-gray-500 font-semibold">Uploading...</p>
                    </div>
                  ) : councilForm.photo_url ? (
                    <div className="text-center space-y-2 pointer-events-none">
                      <img src={councilForm.photo_url} alt="Member Preview" className="w-20 h-20 rounded-full object-cover border mx-auto" />
                      <p className="text-xxs text-green-600 font-semibold">Upload complete! Click to change.</p>
                    </div>
                  ) : (
                    <div className="space-y-2 text-center pointer-events-none">
                      <Upload className="mx-auto h-8 w-8 text-gray-400" />
                      <p className="text-xs text-gray-500">Drag & drop photo here, or click to upload</p>
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileSelect(e, 'council')}
                    className="hidden"
                    id="council-image-upload"
                  />
                </label>
              </div>
              <button type="submit" className="inline-flex items-center px-4 py-2 bg-primary hover:bg-primary-dark text-white rounded-md text-sm font-semibold">
                <Plus className="h-4 w-4 mr-2" />
                <span>Add Member</span>
              </button>
            </form>

            <div className="border-t border-gray-100 pt-6">
              <h3 className="font-heading font-bold text-sm text-primary mb-4">Existing Council Members</h3>
              {councilMembers.length === 0 ? (
                <p className="text-xs text-gray-500">No council members added in database. Displaying default static list on frontend.</p>
              ) : (
                <div className="space-y-3">
                  {councilMembers.map((m) => (
                    <div key={m.id} className="flex justify-between items-center border border-gray-100 p-3 rounded-md">
                      <div className="flex items-center space-x-3">
                        {m.photo_url ? (
                          <img src={m.photo_url} alt="" className="w-10 h-10 rounded-full object-cover" />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-400">?</div>
                        )}
                        <div>
                          <p className="text-sm font-bold text-primary">{m.name}</p>
                          <p className="text-xxs text-gray-500">{m.email ? `Email: ${m.email} | ` : ''}{m.batch ? `${m.batch} | ` : ''}{m.designation ? `${m.designation} | ` : ''}Order: {m.serial_number || 'N/A'}{m.phone ? ` | ${m.phone}` : ''}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button onClick={() => handleStartEdit('council', m)} className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-md text-[11px] font-semibold transition-colors">
                          <Pencil className="h-3 w-3" /> Edit
                        </button>
                        <button onClick={() => handleDeleteCouncilMember(m.id)} className="text-red-500 hover:text-red-700 p-1">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Module: Manage Coordinators */}
        {activeModule === 'manage_coordinators' && (
          <div className="space-y-6">
            <h2 className="font-heading font-bold text-xl text-primary border-b pb-3">Manage Batch Coordinators</h2>
            <form onSubmit={handleCreateCoordinator} className="space-y-4">
              <h3 className="font-heading font-bold text-sm text-secondary">Add New Coordinator</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={coordinatorForm.name}
                    onChange={(e) => setCoordinatorForm({ ...coordinatorForm, name: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Batch Year</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 2024"
                    value={coordinatorForm.batch}
                    onChange={(e) => setCoordinatorForm({ ...coordinatorForm, batch: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 outline-none text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Email</label>
                  <input
                    type="email"
                    value={coordinatorForm.email}
                    onChange={(e) => setCoordinatorForm({ ...coordinatorForm, email: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">WhatsApp / Phone</label>
                  <input
                    type="text"
                    placeholder="e.g. +91 98765..."
                    value={coordinatorForm.whatsapp}
                    onChange={(e) => setCoordinatorForm({ ...coordinatorForm, whatsapp: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">LinkedIn URL</label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={coordinatorForm.linkedin}
                    onChange={(e) => setCoordinatorForm({ ...coordinatorForm, linkedin: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 outline-none text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-2">Coordinator Photo (Drag & Drop or Click to Select)</label>
                <label
                  htmlFor="coordinator-image-upload"
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, 'coordinator')}
                  className="mt-1 flex flex-col justify-center items-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md bg-gray-50 hover:bg-gray-100 transition-colors cursor-pointer block"
                >
                  {uploading.coordinator ? (
                    <div className="text-center space-y-2 pointer-events-none">
                      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-primary mx-auto"></div>
                      <p className="text-xxs text-gray-500 font-semibold">Uploading...</p>
                    </div>
                  ) : coordinatorForm.photo_url ? (
                    <div className="text-center space-y-2 pointer-events-none">
                      <img src={coordinatorForm.photo_url} alt="Coordinator Preview" className="w-16 h-16 rounded-full object-cover border mx-auto" />
                      <p className="text-xxs text-green-600 font-semibold">Upload complete! Click to change.</p>
                    </div>
                  ) : (
                    <div className="space-y-2 text-center pointer-events-none">
                      <Upload className="mx-auto h-8 w-8 text-gray-400" />
                      <p className="text-xs text-gray-500">Drag & drop photo here, or click to upload</p>
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileSelect(e, 'coordinator')}
                    className="hidden"
                    id="coordinator-image-upload"
                  />
                </label>
              </div>
              <button type="submit" className="inline-flex items-center px-4 py-2 bg-primary hover:bg-primary-dark text-white rounded-md text-sm font-semibold">
                <Plus className="h-4 w-4 mr-2" />
                <span>Add Coordinator</span>
              </button>
            </form>

            <div className="border-t border-gray-100 pt-6">
              <h3 className="font-heading font-bold text-sm text-primary mb-4">Existing Batch Coordinators</h3>
              {batchCoordinators.length === 0 ? (
                <p className="text-xs text-gray-500">No coordinators added in database. Displaying default static list on frontend.</p>
              ) : (
                <div className="space-y-3">
                  {batchCoordinators.map((c) => (
                    <div key={c.id} className="flex justify-between items-center border border-gray-100 p-3 rounded-md">
                      <div className="flex items-center space-x-3">
                        {c.photo_url ? (
                          <img src={c.photo_url} alt="" className="w-10 h-10 rounded-full object-cover" />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-400">?</div>
                        )}
                        <div>
                          <p className="text-sm font-bold text-primary">{c.name}</p>
                          <p className="text-xxs text-gray-500">Class of {c.batch} | {c.email || 'No email'}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button onClick={() => handleStartEdit('coordinator', c)} className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-md text-[11px] font-semibold transition-colors">
                          <Pencil className="h-3 w-3" /> Edit
                        </button>
                        <button onClick={() => handleDeleteCoordinator(c.id)} className="text-red-500 hover:text-red-700 p-1">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Module: Manage Scholarships */}
        {activeModule === 'manage_scholarships' && (
          <div className="space-y-6">
            <h2 className="font-heading font-bold text-xl text-primary border-b pb-3">Manage Scholarships</h2>
            <form onSubmit={handleCreateScholarship} className="space-y-4">
              <h3 className="font-heading font-bold text-sm text-secondary">Create New Scholarship Opportunity</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Scholarship Title</label>
                  <input
                    type="text"
                    required
                    value={scholarshipForm.title}
                    onChange={(e) => setScholarshipForm({ ...scholarshipForm, title: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Amount / Reward Value</label>
                  <input
                    type="text"
                    placeholder="e.g. ₹50,000 / Full Tuition"
                    value={scholarshipForm.amount}
                    onChange={(e) => setScholarshipForm({ ...scholarshipForm, amount: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 outline-none text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Deadline / Date</label>
                  <input
                    type="text"
                    placeholder="e.g. Oct 15, 2026"
                    value={scholarshipForm.deadline}
                    onChange={(e) => setScholarshipForm({ ...scholarshipForm, deadline: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Application URL (Optional)</label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={scholarshipForm.apply_url}
                    onChange={(e) => setScholarshipForm({ ...scholarshipForm, apply_url: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 outline-none text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Eligibility Criteria</label>
                <input
                  type="text"
                  placeholder="e.g. Science stream graduates, GPA above 3.8"
                  value={scholarshipForm.eligibility}
                  onChange={(e) => setScholarshipForm({ ...scholarshipForm, eligibility: e.target.value })}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 outline-none text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Description</label>
                <textarea
                  required
                  rows="3"
                  value={scholarshipForm.description}
                  onChange={(e) => setScholarshipForm({ ...scholarshipForm, description: e.target.value })}
                  className="w-full border border-gray-300 rounded-md p-3 outline-none text-sm"
                />
              </div>
              <button type="submit" className="inline-flex items-center px-4 py-2 bg-primary hover:bg-primary-dark text-white rounded-md text-sm font-semibold">
                <Plus className="h-4 w-4 mr-2" />
                <span>Create Scholarship</span>
              </button>
            </form>

            <div className="border-t border-gray-100 pt-6">
              <h3 className="font-heading font-bold text-sm text-primary mb-4">Existing Scholarships</h3>
              {scholarshipsList.length === 0 ? (
                <p className="text-xs text-gray-500">No scholarships available in database.</p>
              ) : (
                <div className="space-y-3">
                  {scholarshipsList.map((s) => (
                    <div key={s.id} className="flex justify-between items-center border border-gray-100 p-3 rounded-md">
                      <div>
                        <p className="text-sm font-bold text-primary">{s.title}</p>
                        <p className="text-xxs text-gray-500">{s.amount || 'No value specified'} | Deadline: {s.deadline || 'N/A'}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button onClick={() => handleStartEdit('scholarship', s)} className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-md text-[11px] font-semibold transition-colors">
                          <Pencil className="h-3 w-3" /> Edit
                        </button>
                        <button onClick={() => handleDeleteScholarship(s.id)} className="text-red-500 hover:text-red-700 p-1">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Module: Manage Distinguished */}
        {activeModule === 'manage_distinguished' && (
          <div className="space-y-6">
            <h2 className="font-heading font-bold text-xl text-primary border-b pb-3">Manage Distinguished Alumni</h2>
            <form onSubmit={handleCreateDistinguished} className="space-y-4">
              <h3 className="font-heading font-bold text-sm text-secondary">Add Distinguished Alumnus</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={distinguishedForm.name}
                    onChange={(e) => setDistinguishedForm({ ...distinguishedForm, name: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Batch Year</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 2008"
                    value={distinguishedForm.batch}
                    onChange={(e) => setDistinguishedForm({ ...distinguishedForm, batch: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 outline-none text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Job Role / Title</label>
                  <input
                    type="text"
                    placeholder="e.g. Lead Researcher, CEO"
                    value={distinguishedForm.role}
                    onChange={(e) => setDistinguishedForm({ ...distinguishedForm, role: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Company / Institution</label>
                  <input
                    type="text"
                    placeholder="e.g. Google, MIT"
                    value={distinguishedForm.company}
                    onChange={(e) => setDistinguishedForm({ ...distinguishedForm, company: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 outline-none text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Key Achievements</label>
                <textarea
                  required
                  rows="2"
                  placeholder="Summarize awards, milestones, or contributions..."
                  value={distinguishedForm.achievements}
                  onChange={(e) => setDistinguishedForm({ ...distinguishedForm, achievements: e.target.value })}
                  className="w-full border border-gray-300 rounded-md p-3 outline-none text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-2">Alumnus Photo (Drag & Drop or Click to Select)</label>
                <label
                  htmlFor="distinguished-image-upload"
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, 'distinguished')}
                  className="mt-1 flex flex-col justify-center items-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md bg-gray-50 hover:bg-gray-100 transition-colors cursor-pointer block"
                >
                  {uploading.distinguished ? (
                    <div className="text-center space-y-2 pointer-events-none">
                      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-primary mx-auto"></div>
                      <p className="text-xxs text-gray-500 font-semibold">Uploading...</p>
                    </div>
                  ) : distinguishedForm.photo_url ? (
                    <div className="text-center space-y-2 pointer-events-none">
                      <img src={distinguishedForm.photo_url} alt="Distinguished Preview" className="w-16 h-16 rounded-full object-cover border mx-auto" />
                      <p className="text-xxs text-green-600 font-semibold">Upload complete! Click to change.</p>
                    </div>
                  ) : (
                    <div className="space-y-2 text-center pointer-events-none">
                      <Upload className="mx-auto h-8 w-8 text-gray-400" />
                      <p className="text-xs text-gray-500">Drag & drop photo here, or click to upload</p>
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileSelect(e, 'distinguished')}
                    className="hidden"
                    id="distinguished-image-upload"
                  />
                </label>
              </div>
              <button type="submit" className="inline-flex items-center px-4 py-2 bg-primary hover:bg-primary-dark text-white rounded-md text-sm font-semibold">
                <Plus className="h-4 w-4 mr-2" />
                <span>Add Alumnus</span>
              </button>
            </form>

            <div className="border-t border-gray-100 pt-6">
              <h3 className="font-heading font-bold text-sm text-primary mb-4">Existing Distinguished Alumni</h3>
              {distinguishedList.length === 0 ? (
                <p className="text-xs text-gray-500">No distinguished alumni in database. Displaying default static list on frontend.</p>
              ) : (
                <div className="space-y-3">
                  {distinguishedList.map((d) => (
                    <div key={d.id} className="flex justify-between items-center border border-gray-100 p-3 rounded-md">
                      <div className="flex items-center space-x-3">
                        {d.photo_url ? (
                          <img src={d.photo_url} alt="" className="w-10 h-10 rounded-full object-cover" />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-400">?</div>
                        )}
                        <div>
                          <p className="text-sm font-bold text-primary">{d.name}</p>
                          <p className="text-xxs text-gray-500">Class of {d.batch} | {d.role} at {d.company}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button onClick={() => handleStartEdit('distinguished', d)} className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-md text-[11px] font-semibold transition-colors">
                          <Pencil className="h-3 w-3" /> Edit
                        </button>
                        <button onClick={() => handleDeleteDistinguished(d.id)} className="text-red-500 hover:text-red-700 p-1">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
