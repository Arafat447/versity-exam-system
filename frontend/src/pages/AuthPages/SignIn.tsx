import SignInForm from "@/components/auth/SignInForm";
import PageMeta from "@/components/common/PageMeta";
import AuthLayout from "./AuthPageLayout";

export default function SignIn() {
  return (
    <>
      <PageMeta
        title="Sign In | SUEMS"
        description="Smart University Exam System"
      />
      <AuthLayout>
        <SignInForm />
      </AuthLayout>
    </>
  );
}
