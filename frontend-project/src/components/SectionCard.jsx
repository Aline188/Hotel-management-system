function SectionCard({ title, description, action, children }) {
  return (
    <section className="panel">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0a2f38]">{title}</h2>
          {description ? <p className="mt-1 text-sm text-slate-600">{description}</p> : null}
        </div>
        {action || null}
      </div>
      {children}
    </section>
  )
}

export default SectionCard
