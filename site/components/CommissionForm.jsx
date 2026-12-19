'use client';
import { useState, useRef } from 'react'; import { Art } from './bits';
export default function CommissionForm({ services, initial, email, about, aboutArt }) {
  const [state, set] = useState('idle'), [errs, setErrs] = useState({}), [files, setFiles] = useState([]), form = useRef(), done = useRef(); const [svc, setSvc] = useState(initial);
  const submit = async (e) => {
    e.preventDefault(); const fd = new FormData(form.current); fd.delete('files'); files.forEach((f) => fd.append('files', f)); set('sending'); setErrs({});
    const fail = (x) => { setErrs(x); set('idle'); const el = form.current.elements[Object.keys(x)[0]]; (el instanceof RadioNodeList ? el[0] : el)?.focus?.(); };
    try { const r = await fetch('/api/commission', { method: 'POST', body: fd }), j = await r.json(); if (r.ok) { set('sent'); setTimeout(() => { done.current?.focus(); done.current?.scrollIntoView({ block: 'center' }); }); return; } fail(j.errors || { form: 'Something went wrong. Please try again.' }); }
    catch { fail({ form: 'Your message did not send. Check your connection and try again. Nothing you typed is lost.' }); }
  };
  const tooBig = (n) => (n.reduce((s, f) => s + f.size, 0) > 20e6 ? 'Those files add up to more than 20 MB. Remove one, or share a link instead.' : undefined);
  const put = (n) => { setFiles(n); setErrs((o) => ({ ...o, files: tooBig(n) })); };
  const pic = (svc && services.find((s) => s.name === svc)?.art) || aboutArt || services[0]?.art;
  if (state === 'sent') return <div className="paper sent" tabIndex="-1" ref={done}><h2 className="plain">Your brief is in.</h2><p>It is in Cassandra’s studio inbox now. Replies go to the email address you gave.</p><a className="btn" href="/work">Look around while you wait</a></div>;
  const F = ({ n, label, hint, opt, children }) => <div className="field"><label htmlFor={n}>{label}{opt && <span className="opt"> (optional)</span>}</label>{hint && <p id={`${n}-h`} className="hint">{hint}</p>}{children}{errs[n] && <p className="err" id={`${n}-e`}>{errs[n]}</p>}</div>;
  const p = (n, hint) => ({ id: n, name: n, 'aria-invalid': !!errs[n] || undefined, 'aria-describedby': [hint && `${n}-h`, errs[n] && `${n}-e`].filter(Boolean).join(' ') || undefined });
  const need = services.find((s) => s.name === svc)?.send;
  return <div className="order"><div className="paper"><form ref={form} className="form" onSubmit={submit} noValidate>
    <fieldset className="picks"><legend>Pick the closest one</legend>{[...services.map((s) => s.name), 'Something else'].map((s) => <label key={s}><input type="radio" name="service" value={s} checked={svc === s} onChange={() => setSvc(s)} /><span>{s}</span></label>)}{errs.service && <p className="err">{errs.service}</p>}</fieldset>
    {F({ n: 'brief', label: 'Tell me about it', hint: need ? `Helpful to include: ${need.charAt(0).toLowerCase() + need.slice(1)}` : 'What is it, who is it for, and what do you need?', children: <textarea rows="7" required defaultValue={about ? `I saw “${about}” and ` : ''} {...p('brief', 1)} /> })}
    <div className="two">{F({ n: 'budget', label: 'Budget', opt: 1, hint: 'A range is fine. Any currency.', children: <input {...p('budget', 1)} /> })}{F({ n: 'deadline', label: 'Deadline', opt: 1, hint: 'A date, or “no rush”.', children: <input {...p('deadline', 1)} /> })}</div>
    <div className="field"><label htmlFor="files">References <span className="opt">(optional)</span></label><p className="hint" id="files-h">Up to 5 images or PDFs, 20 MB in total. Please share only work you have permission to send.</p><input id="files" name="files" type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif,application/pdf" aria-describedby="files-h" onChange={(e) => { put([...files, ...e.target.files].slice(0, 5)); e.target.value = ''; }} />
      {files.length > 0 && <ul className="filelist">{files.map((f, i) => <li key={i}><span>{f.name}</span><button type="button" onClick={() => put(files.filter((_, j) => j !== i))}>Remove<span className="sr"> {f.name}</span></button></li>)}</ul>}{errs.files && <p className="err">{errs.files}</p>}</div>
    <div className="two">{F({ n: 'name', label: 'Your name', children: <input required autoComplete="name" {...p('name')} /> })}{F({ n: 'email', label: 'Your email', children: <input required type="email" autoComplete="email" {...p('email')} /> })}</div>
    <div className="hp" aria-hidden="true"><label>Leave this empty<input name="website" tabIndex="-1" autoComplete="off" /></label></div>
    <div role="alert">{errs.form && <p className="err">{errs.form}</p>}</div>
    <div><button className="btn big" disabled={state === 'sending' || !!tooBig(files)}>{state === 'sending' ? 'Sending…' : 'Send the brief'}</button>{email && <p className="hint">Or write to <a href={`mailto:${email}`}>{email}</a>. Your details are kept only to answer you.</p>}</div></form></div>{pic && <figure><Art key={pic.id} m={pic.media} alt={pic.alt} sizes="30vw" /><figcaption>{pic.title}</figcaption></figure>}</div>;
}
