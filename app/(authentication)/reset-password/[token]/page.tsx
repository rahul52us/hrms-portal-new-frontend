import ResetPasswordClient from "./ResetPasswordClient";

export function generateStaticParams() {
  return [{ token: "reset" }];
}

export default async function ResetPasswordPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <ResetPasswordClient initialToken={token} />;
}
