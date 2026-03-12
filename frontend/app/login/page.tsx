import { LoginForm } from '@/components/auth/LoginForm'

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col bg-zinc-950">
      <header className="px-8 py-6 border-b border-zinc-800">
        <h1 className="text-xl font-semibold text-white">Aura Wellness</h1>
        <p className="text-sm text-zinc-400">Customer Service Portal</p>
      </header>
      <div className="flex-1 flex items-center justify-center p-4">
        <LoginForm />
      </div>
    </div>
  )
}
