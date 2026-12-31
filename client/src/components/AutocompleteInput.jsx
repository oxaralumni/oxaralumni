import React, { useState, useEffect, useRef } from 'react'
import { ChevronDown, Check, X } from 'lucide-react'

export default function AutocompleteInput({
  label,
  name,
  value = '',
  onChange,
  placeholder = '',
  options = [],
  required = false,
  helperText = ''
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [highlightedIndex, setHighlightedIndex] = useState(-1)
  const containerRef = useRef(null)
  const inputRef = useRef(null)

  // Filter options based on typed query
  const query = (value || '').trim().toLowerCase()
  const filteredOptions = options.filter(opt => {
    if (!query) return true
    const optLower = opt.toLowerCase()
    return optLower.startsWith(query) || optLower.includes(query)
  }).sort((a, b) => {
    // Exact startsWith first
    const aStarts = a.toLowerCase().startsWith(query)
    const bStarts = b.toLowerCase().startsWith(query)
    if (aStarts && !bStarts) return -1
    if (!aStarts && bStarts) return 1
    return a.localeCompare(b)
  }).slice(0, 20)

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false)
        setHighlightedIndex(-1)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleInputChange = (e) => {
    onChange(e.target.value)
    setIsOpen(true)
    setHighlightedIndex(0)
  }

  const handleSelectOption = (option) => {
    onChange(option)
    setIsOpen(false)
    setHighlightedIndex(-1)
  }

  const handleClear = (e) => {
    e.stopPropagation()
    onChange('')
    setIsOpen(false)
    inputRef.current?.focus()
  }

  const handleKeyDown = (e) => {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setIsOpen(true)
      return
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlightedIndex(prev => (prev < filteredOptions.length - 1 ? prev + 1 : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlightedIndex(prev => (prev > 0 ? prev - 1 : filteredOptions.length - 1))
    } else if (e.key === 'Enter') {
      if (isOpen && highlightedIndex >= 0 && highlightedIndex < filteredOptions.length) {
        e.preventDefault()
        handleSelectOption(filteredOptions[highlightedIndex])
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false)
      setHighlightedIndex(-1)
    }
  }

  return (
    <div className="relative" ref={containerRef}>
      {label && (
        <label className="block text-xs font-semibold text-gray-700 mb-1.5">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}

      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          name={name}
          value={value}
          onChange={handleInputChange}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          required={required}
          autoComplete="off"
          className="w-full border border-gray-300 bg-white text-[#07131D] placeholder:text-gray-400 font-medium rounded-lg px-3.5 py-2.5 pr-14 outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all text-sm shadow-sm"
        />

        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center space-x-1">
          {value && (
            <button
              type="button"
              tabIndex={-1}
              onClick={handleClear}
              className="text-gray-300 hover:text-gray-500 p-0.5 rounded transition-colors"
              title="Clear"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            onClick={() => {
              setIsOpen(prev => !prev)
              inputRef.current?.focus()
            }}
            className="text-gray-400 hover:text-gray-600 p-0.5"
          >
            <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>

      {helperText && (
        <p className="text-[11px] text-gray-400 mt-1">{helperText}</p>
      )}

      {/* Floating Dropdown */}
      {isOpen && (
        <div className="absolute z-50 left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-xl max-h-56 overflow-y-auto divide-y divide-gray-50 text-left">
          {filteredOptions.length > 0 ? (
            filteredOptions.map((opt, index) => {
              const isSelected = value.trim().toLowerCase() === opt.toLowerCase()
              const isHighlighted = index === highlightedIndex

              return (
                <div
                  key={opt}
                  onMouseDown={(e) => {
                    e.preventDefault()
                    handleSelectOption(opt)
                  }}
                  onMouseEnter={() => setHighlightedIndex(index)}
                  className={`px-3.5 py-2 text-xs sm:text-sm cursor-pointer flex items-center justify-between transition-colors ${
                    isHighlighted ? 'bg-amber-50 text-primary font-semibold' : 'text-gray-800 hover:bg-gray-50'
                  }`}
                >
                  <span className="truncate mr-2">{opt}</span>
                  {isSelected && <Check className="h-3.5 w-3.5 text-primary flex-shrink-0" />}
                </div>
              )
            })
          ) : (
            <div className="px-3.5 py-2.5 text-xs text-gray-500">
              No matching suggestions. You can keep your custom entry.
            </div>
          )}

          {value && filteredOptions.length > 0 && !filteredOptions.some(opt => opt.toLowerCase() === value.trim().toLowerCase()) && (
            <div className="px-3.5 py-1.5 text-[11px] text-gray-400 bg-gray-50 flex items-center justify-between">
              <span>Use custom:</span>
              <span className="font-semibold text-primary truncate max-w-[200px]">"{value}"</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
