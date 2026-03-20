import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/axios'
import toast from 'react-hot-toast'

const INITIAL = {
  education: 'Graduate', self_employed: 'No', no_of_dependents: '0',
  income_annum: '', loan_amount: '', loan_term: '12', cibil_score: '',
  residential_assets_value: '0', commercial_assets_value: '0',
  luxury_assets_value: '0', bank_asset_value: '0',
}

const Field = ({ label, hint, error, children }) => (
  <div className="flex flex-col gap-1">
    <label className="text-sm font-medium text-gray-700">{label}</label>
    {hint && <span className="text-xs text-gray-400">{hint}</span>}
    {children}
    {error && <span className="text-xs text-red-500">{error}</span>}
  </div>
)

const Select = ({ name, value, onChange, options }) => (
  <select name={name} value={value} onChange={onChange}
    className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white">
    {options.map(o => <option key={o} value={o}>{o}</option>)}
  </select>
)

const NumInput = ({ name, value, onChange, placeholder, min = "0", max }) => (
  <input
    type="number" name={name} value={value} onChange={onChange}
    placeholder={placeholder} min={min} max={max}
    onKeyDown={(e) => { if (['-', 'e', 'E', '+'].includes(e.key)) e.preventDefault() }}
    onPaste={(e) => { const t = e.clipboardData.getData('text'); if (!/^\d+\.?\d*$/.test(t)) e.preventDefault() }}
    className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
  />
)

function validate(form) {
  const errors = {}
  if (!form.income_annum) errors.income_annum = 'Required'
  else if (parseFloat(form.income_annum) <= 0) errors.income_annum = 'Must be greater than 0'

  if (!form.loan_amount) errors.loan_amount = 'Required'
  else if (parseFloat(form.loan_amount) <= 0) errors.loan_amount = 'Must be greater than 0'

  if (!form.cibil_score) errors.cibil_score = 'Required'
  else if (parseInt(form.cibil_score) < 300 || parseInt(form.cibil_score) > 900)
    errors.cibil_score = 'Must be between 300 and 900'

  const assetFields = ['residential_assets_value', 'commercial_assets_value', 'luxury_assets_value', 'bank_asset_value']
  assetFields.forEach(f => {
    if (parseFloat(form[f]) < 0) errors[f] = 'Cannot be negative'
  })
  return errors
}

export default function PredictForm() {
  const [form, setForm] = useState(INITIAL)
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const submitting = useRef(false)  // prevent duplicate requests
  const navigate = useNavigate()

  const handleChange = (e) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
    setErrors(prev => ({ ...prev, [e.target.name]: undefined }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting.current) return  // block duplicate clicks
    const errs = validate(form)
    if (Object.keys(errs).length > 0) {
      setErrors(errs)
      toast.error('Please fix the errors before submitting')
      return
    }
    submitting.current = true
    setLoading(true)
    try {
      const payload = {
        education: form.education,
        self_employed: form.self_employed,
        no_of_dependents: parseInt(form.no_of_dependents),
        income_annum: parseFloat(form.income_annum),
        loan_amount: parseFloat(form.loan_amount),
        loan_term: parseInt(form.loan_term),
        cibil_score: parseInt(form.cibil_score),
        residential_assets_value: parseFloat(form.residential_assets_value) || 0,
        commercial_assets_value: parseFloat(form.commercial_assets_value) || 0,
        luxury_assets_value: parseFloat(form.luxury_assets_value) || 0,
        bank_asset_value: parseFloat(form.bank_asset_value) || 0,
      }
      const { data } = await api.post('/predict', payload)
      navigate('/result', { state: { result: data, input: form } })
    } catch (err) {
      const msg = err.response?.data?.detail
      if (Array.isArray(msg)) {
        // Pydantic validation errors
        msg.forEach(e => toast.error(`${e.loc?.slice(-1)[0]}: ${e.msg}`))
      } else {
        toast.error(msg || 'Prediction failed. Is the backend running?')
      }
    } finally {
      setLoading(false)
      submitting.current = false
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-md p-8">
        <h2 className="text-2xl font-bold text-gray-800 mb-1">Loan Eligibility Check</h2>
        <p className="text-gray-500 text-sm mb-6">Fill in your financial details for an instant AI prediction.</p>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-5" noValidate>

          <Field label="Education">
            <Select name="education" value={form.education} onChange={handleChange} options={['Graduate', 'Not Graduate']} />
          </Field>

          <Field label="Self Employed">
            <Select name="self_employed" value={form.self_employed} onChange={handleChange} options={['Yes', 'No']} />
          </Field>

          <Field label="Number of Dependents">
            <Select name="no_of_dependents" value={form.no_of_dependents} onChange={handleChange}
              options={['0','1','2','3','4','5']} />
          </Field>

          <Field label="Loan Term (years)">
            <Select name="loan_term" value={form.loan_term} onChange={handleChange}
              options={['2','4','6','8','10','12','14','16','18','20']} />
          </Field>

          <Field label="Annual Income (₹)" hint="e.g. 9,60,0000" error={errors.income_annum}>
            <NumInput name="income_annum" value={form.income_annum} onChange={handleChange} placeholder="e.g. 9600000" min="1" />
          </Field>

          <Field label="Loan Amount (₹)" hint="e.g. 2,99,00,000" error={errors.loan_amount}>
            <NumInput name="loan_amount" value={form.loan_amount} onChange={handleChange} placeholder="e.g. 29900000" min="1" />
          </Field>

          <Field label="CIBIL Score" hint="300 – 900" error={errors.cibil_score}>
            <NumInput name="cibil_score" value={form.cibil_score} onChange={handleChange} placeholder="e.g. 750" min="300" max="900" />
          </Field>

          <Field label="Residential Assets Value (₹)" error={errors.residential_assets_value}>
            <NumInput name="residential_assets_value" value={form.residential_assets_value} onChange={handleChange} placeholder="e.g. 2400000" />
          </Field>

          <Field label="Commercial Assets Value (₹)" error={errors.commercial_assets_value}>
            <NumInput name="commercial_assets_value" value={form.commercial_assets_value} onChange={handleChange} placeholder="e.g. 17600000" />
          </Field>

          <Field label="Luxury Assets Value (₹)" error={errors.luxury_assets_value}>
            <NumInput name="luxury_assets_value" value={form.luxury_assets_value} onChange={handleChange} placeholder="e.g. 22700000" />
          </Field>

          <Field label="Bank Asset Value (₹)" error={errors.bank_asset_value}>
            <NumInput name="bank_asset_value" value={form.bank_asset_value} onChange={handleChange} placeholder="e.g. 8000000" />
          </Field>

          <div className="sm:col-span-2 mt-2">
            <button type="submit" disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition flex items-center justify-center gap-2">
              {loading ? <><span className="animate-spin inline-block">⏳</span> Analyzing...</> : '🔍 Predict Loan Approval'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
