// /account/login: where business owners log in, with the email and password
// they chose when they applied.
import Link from "next/link";
import LoginForm from "@/components/LoginForm";
import { logIn } from "../actions";

export default function AccountLoginPage() {
  return (
    <div className="mx-auto max-w-sm">
      <h1 className="text-2xl font-bold text-gray-900">Business login</h1>
      <p className="mt-2 text-gray-600">
        Use the email and password you chose when you applied.
      </p>
      <LoginForm action={logIn} />
      <p className="mt-6 text-sm text-gray-600">
        Not on GEMS yet?{" "}
        <Link
          href="/join"
          className="font-semibold text-emerald-700 underline hover:text-emerald-900"
        >
          Apply here
        </Link>
      </p>
    </div>
  );
}
