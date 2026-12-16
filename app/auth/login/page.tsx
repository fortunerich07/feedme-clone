import { LoginForm } from "@/components/login-form";

export default async function Page({ searchParams }: PageProps<"/auth/login">) {
  const { next } = await searchParams;
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 items-center px-4 pb-16">
      <div className="w-full">
        <LoginForm next={typeof next === "string" ? next : undefined} />
      </div>
    </main>
  );
}
