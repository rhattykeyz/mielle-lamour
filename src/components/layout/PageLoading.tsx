export function PageLoading() {
  return (
    <div className="grid min-h-[12rem] place-items-center p-8" role="status" aria-live="polite">
      <div className="flex items-center gap-3 rounded-full border border-white/70 bg-white/80 px-5 py-3 text-sm text-[#4A1F2E] shadow-lg backdrop-blur-md">
        <span
          className="h-4 w-4 animate-spin rounded-full border-2 border-[#E8CFC4] border-t-[#B76E79]"
          aria-hidden="true"
        />
        Loading page…
      </div>
    </div>
  );
}
