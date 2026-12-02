/**
 * Campo de formulário reutilizável (input).
 *
 * Props:
 * - label: texto acima do campo
 * - tipo: type do input (text, email, password, number...)
 * - name, value, onChange: controlados pelo formulário
 * - placeholder, min: repassados ao input
 */
export default function CampoFormulario({
  label,
  tipo = 'text',
  name,
  value,
  onChange,
  placeholder,
  min,
  step,
}) {
  return (
    <label className="campo">
      <span className="campo-label">{label}</span>
      <input
        className="campo-input"
        data-qa={name}
        type={tipo}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        min={min}
        step={step}
      />
    </label>
  )
}
