import { Navigate, useLocation, useSearchParams } from "react-router-dom";

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const gymCode = searchParams.get("gymCode")?.trim();
  const destination = gymCode ? `/join/${encodeURIComponent(gymCode)}` : "/join";
  return <Navigate to={`${destination}${location.search}`} replace />;
}