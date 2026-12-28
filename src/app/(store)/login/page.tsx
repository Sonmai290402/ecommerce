import Login from "@/modules/auth/Login";

export default function Page(props: PageProps<"/login">) {
  return <Login {...props} />;
}
