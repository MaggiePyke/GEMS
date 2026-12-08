// /admin/login: the admin's email and password form.
import LoginForm from "./LoginForm";

export default function AdminLoginPage() {
  return (
    <div className="mx-auto max-w-sm">
      <h1 className="text-2xl font-bold text-gray-900">Admin login</h1>
      <p className="mt-2 text-gray-600">Only the GEMS admin can log in here.</p>
      <LoginForm />
    </div>
  );
}
