import { useEffect, useId, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Activity, ArrowRight, Check, CheckCircle2, ChevronDown, HeartPulse, Scale } from 'lucide-react';
import { User } from '../../types';
import { serviceFor } from '../../services/apiClient';
import { useAction } from '../../hooks/useAction';
import { PressureInput } from '../../services/contracts';
import { outsidePressureReference } from '../../domain/pressure';
import { measurementFormInput } from '../../domain/validation';
import styles from './MeasurementForm.module.css';

type FormInput = z.infer<typeof measurementFormInput>;
type MeasurementField = 'systolic' | 'diastolic' | 'pulse' | 'weight';
const blank = { systolic: '', diastolic: '', pulse: '', weight: '' };
const fieldLabels: Record<MeasurementField, string> = {
  systolic: 'Número de arriba',
  diastolic: 'Número de abajo',
  pulse: 'Pulso (opcional)',
  weight: 'Peso en kg',
};

export function MeasurementForm({ actor, patientId }: { actor: User; patientId: string }) {
  const { register, handleSubmit, reset, control, setFocus, setValue, trigger, clearErrors, formState: { errors } } = useForm<FormInput>({
    resolver: zodResolver(measurementFormInput), defaultValues: { type: 'pressure', ...blank },
  });
  const type = useWatch({ control, name: 'type' });
  const pulse = useWatch({ control, name: 'pulse' });
  const [pressureAlert, setPressureAlert] = useState(false);
  const [saved, setSaved] = useState(false);
  const [review, setReview] = useState<FormInput | null>(null);
  const [guided, setGuided] = useState(true);
  const [step, setStep] = useState(0);
  const swipe = useRef<{x: number; y: number} | null>(null);
  const action = useAction();
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  const savedMessage = useRef<HTMLParagraphElement>(null);
  const pulseDetails = useRef<HTMLDetailsElement>(null);
  const pending = useRef<{ fingerprint: string; input: PressureInput }>();
  const prefix = useId();
  const hintId = `${prefix}-instructions`;
  const number = (value: string) => value.trim() ? Number(value) : NaN;
  const weightNumber = (value: string) => number(value.replace(',', '.'));
  const firstField = type === 'weight' ? 'weight' : 'systolic';
  const nextStep = async () => {
    if (await trigger('systolic', { shouldFocus: true })) {
      setStep(1);
      requestAnimationFrame(() => setFocus('diastolic'));
    }
  };
  const previousStep = () => { setStep(0); requestAnimationFrame(() => setFocus(firstField)); };
  const changeMode = (value: boolean) => { setGuided(value); setStep(0); clearErrors(); };

  useEffect(() => { if (review) reviewHeading.current?.focus(); }, [review]);
  useEffect(() => { if (saved) savedMessage.current?.focus(); }, [saved]);
  useEffect(() => {
    if (errors.pulse && pulseDetails.current) { pulseDetails.current.open = true; setFocus('pulse'); }
  }, [errors.pulse, setFocus]);

  const submit = async (value: FormInput) => {
    const fingerprint = JSON.stringify(value);
    const input = pending.current?.fingerprint === fingerprint ? pending.current.input : {
      systolic: number(value.systolic), diastolic: number(value.diastolic),
      pulse: value.pulse.trim() ? number(value.pulse) : undefined, recordedAt: new Date().toISOString(),
    };
    pending.current = { fingerprint, input };
    const success = await action.run(fingerprint, id => value.type === 'weight'
      ? serviceFor(actor).weight(patientId, weightNumber(value.weight), id)
      : serviceFor(actor).pressure(patientId, input, id));
    if (success) {
      reset({ type: value.type, ...blank });
      pending.current = undefined;
      setReview(null);
      setPressureAlert(value.type === 'pressure' && outsidePressureReference(input.systolic, input.diastolic));
      setSaved(true);
      setStep(0);
    }
  };

  const edit = () => {
    setReview(null);
    setStep(0);
    requestAnimationFrame(() => setFocus(type === 'weight' ? 'weight' : 'systolic'));
  };
  const chooseType = (value: FormInput['type']) => {
    setValue('type', value);
    clearErrors();
    setSaved(false);
    setStep(0);
  };
  const field = (name: MeasurementField, optional = false) => {
    const fieldId = `${prefix}-${name}`;
    const errorId = `${fieldId}-error`;
    const unit = name === 'weight' ? 'kg' : name === 'pulse' ? 'latidos/min' : 'mmHg';
    return <div className={styles.field}>
      <label htmlFor={fieldId} className={styles.fieldLabel}>{fieldLabels[name]}{(name === 'systolic' || name === 'diastolic') && <span aria-hidden="true">{name === 'systolic' ? 'SYS' : 'DIA'}</span>}</label>
      <div className={`${styles.inputBox} ${errors[name] ? styles.inputInvalid : ''}`}>
      <input id={fieldId} type="text" inputMode={name === 'weight' ? 'decimal' : 'numeric'} autoComplete="off"
        enterKeyHint={name === 'systolic' ? 'next' : 'done'} placeholder="—"
        className={styles.numberInput}
        required={!optional} {...register(name, { onChange: () => setSaved(false) })} data-testid={`input-${name}`}
        onKeyDown={event => { if (name === 'systolic' && event.key === 'Enter') { event.preventDefault(); if (guided) void nextStep(); else setFocus('diastolic'); } }}
        aria-invalid={!!errors[name]} aria-describedby={`${fieldId}-unit${errors[name] ? ` ${errorId}` : ''}`} />
        <span id={`${fieldId}-unit`} className={styles.unit}>{unit}</span>
      </div>
      {errors[name] && <p id={errorId} className={styles.fieldError}>{errors[name]?.message}</p>}
    </div>;
  };

  return <section className={`measurement-form ${styles.card}`} aria-labelledby={`${prefix}-title`} aria-busy={action.busy}>
    <header className={styles.header}><span className={styles.headerIcon} aria-hidden="true"><HeartPulse size={23} /></span><div>
      <h3 id={`${prefix}-title`} className={styles.title}>Registrar medición</h3><p className={styles.subtitle}>{guided ? 'Una lectura de tu equipo, paso a paso.' : 'Ingresa los valores juntos y revísalos antes de guardar.'}</p>
    </div></header>
    {!saved && !review && <div className={styles.modeSwitch} role="group" aria-label="Forma de registrar la medición"><button type="button" aria-pressed={guided} onClick={() => changeMode(true)}>Paso a paso</button><button type="button" aria-pressed={!guided} onClick={() => changeMode(false)}>Todos los campos</button></div>}
    {!saved && <ol className={styles.steps} aria-label="Pasos para registrar una medición"><li aria-current={!review ? 'step' : undefined}><span aria-hidden="true">{review ? <Check size={14} /> : '1'}</span>{guided && !review && type === 'pressure' ? `Número ${step + 1} de 2` : 'Ingresa los valores'}</li><li aria-current={review ? 'step' : undefined}><span aria-hidden="true">2</span>Revisa y guarda</li></ol>}
    {saved ? <div className={styles.success}>
      <CheckCircle2 className="w-10 h-10 text-emerald-800 mx-auto" aria-hidden="true" />
      <p ref={savedMessage} tabIndex={-1} role="status" className="font-semibold text-emerald-900">Medición guardada. {pressureAlert ? 'Presión fuera del rango de referencia. Se registró un aviso para tu cuidador.' : 'Tu cuidador ya puede consultarla.'}</p>
      <button type="button" className={`btn-secondary ${styles.fullButton}`} onClick={() => { setSaved(false); requestAnimationFrame(() => setFocus(type === 'weight' ? 'weight' : 'systolic')); }}>Registrar otra medición</button>
    </div> : review ? <div className={styles.review} data-testid="measurement-review">
      <div><h4 ref={reviewHeading} tabIndex={-1} className={styles.reviewTitle} aria-describedby={`${prefix}-review-values`}>¿Los valores son correctos?</h4>
      <p className={styles.subtitle}>Compáralos con la pantalla de tu equipo.</p></div>
      <div className={styles.reading} id={`${prefix}-review-values`}>
        <p className="font-semibold">{review.type === 'pressure' ? 'Presión arterial' : 'Peso'}</p>
        <p className="text-3xl font-bold tabular-nums">{review.type === 'pressure' ? <><span className="block text-base font-normal">Número de arriba</span>{review.systolic}<span className="block text-base font-normal">Número de abajo</span>{review.diastolic}</> : review.weight}<span className="block text-base font-normal">{review.type === 'pressure' ? 'mmHg' : 'kg'}</span></p>
        {review.type === 'pressure' && <p>{review.pulse.trim() ? `Pulso: ${review.pulse} latidos/min` : 'Pulso: no registrado'}</p>}
      </div>
      <button type="button" className={`btn-primary ${styles.fullButton}`} disabled={action.busy} data-testid="btn-confirm-vitals" onClick={() => void submit(review)}>{action.busy ? 'Guardando…' : 'Guardar medición'}<Check size={18} aria-hidden="true" /></button>
      <button type="button" className={`btn-secondary ${styles.fullButton}`} disabled={action.busy} onClick={edit}>Corregir números</button>
      {action.error && <p role="alert" className="text-rose-900">{action.error} Puedes volver a intentar guardar.</p>}
    </div> : <form className={styles.form} onSubmit={event => {
      if (guided && type === 'pressure' && step === 0) { event.preventDefault(); void nextStep(); }
      else void handleSubmit(value => setReview(value))(event);
    }} noValidate aria-describedby={hintId}>
      <input type="hidden" {...register('type')} />
      <fieldset className={styles.typeFieldset}>
        <legend className="sr-only">Elige qué vas a registrar</legend>
        <div className={styles.typeOptions} data-testid="measurement-type">
          {([{ value: 'pressure', label: 'Presión', icon: Activity }, { value: 'weight', label: 'Peso', icon: Scale }] as const).map(({ value, label, icon: Icon }) => <button key={value} type="button" aria-pressed={type === value}
            data-testid={`measurement-${value}`} onClick={() => chooseType(value)}
            className={styles.typeOption}>
            <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />{label}{type === value && <Check size={15} aria-hidden="true" />}
          </button>)}
        </div>
      </fieldset>
      <p id={hintId} className={styles.instruction}>{type === 'pressure' ? 'Copia los dos números de tu tensiómetro.' : 'Copia el peso que muestra tu balanza.'}</p>
      {Object.keys(errors).length > 0 && <p role="alert" className="font-semibold text-rose-900">{type === 'pressure' ? 'Lectura pendiente de corrección. Comprueba los valores en tu tensiómetro y edita el campo correspondiente.' : 'Revisa los números marcados para continuar.'}</p>}
      {type === 'pressure' ? <>
        <div className={guided ? styles.guidedFields : styles.pressureFields}>
          {(!guided || step === 0) && field('systolic')}
          {(!guided || step === 1) && field('diastolic')}
        </div>
        {guided && <div className={styles.gestureHint} data-testid="measurement-gesture" onTouchStart={event => { const touch = event.touches[0]; swipe.current = event.touches.length === 1 ? {x:touch.clientX,y:touch.clientY} : null; }}
          onTouchCancel={() => { swipe.current = null; }} onTouchEnd={event => {
            const start = swipe.current; swipe.current = null; const end = event.changedTouches[0];
            if (!start || !end || event.touches.length || Math.abs(end.clientY - start.y) > 30) return;
            if (end.clientX - start.x < -70 && step === 0) void nextStep();
            if (end.clientX - start.x > 70 && step === 1) previousStep();
          }}><span className={styles.touchHint}>Usa los botones o desliza aquí para cambiar de número.</span><span className={styles.keyHint}>Usa los botones para cambiar de número.</span></div>}
        <details ref={pulseDetails} className={styles.pulse} hidden={guided && step === 0}>
          <summary><HeartPulse size={18} aria-hidden="true" /><span>{pulse?.trim() ? `Pulso: ${pulse} · cambiar` : 'Añadir pulso'}<small>Opcional</small></span><ChevronDown size={17} className={styles.pulseChevron} aria-hidden="true" /></summary>
          <div className={styles.pulseContent}>{field('pulse', true)}</div>
        </details>
      </> : <>
        {field('weight')}
        <p className={styles.instruction}>Puedes usar coma o punto decimal.</p>
      </>}
      {guided && type === 'pressure' && step === 1 && <button type="button" className={`btn-secondary ${styles.fullButton}`} onClick={previousStep}>Volver al número de arriba</button>}
      <button type="submit" className={`btn-primary ${styles.fullButton}`} data-testid="btn-save-vitals">{guided && type === 'pressure' && step === 0 ? 'Siguiente: número de abajo' : 'Revisar medición'}<ArrowRight size={18} aria-hidden="true" /></button>
      <p className={styles.footerHint}>Primero revisas los valores. Después decides guardarlos.</p>
    </form>}
  </section>;
}
