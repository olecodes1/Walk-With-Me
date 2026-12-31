import { Link } from "react-router-dom";
import EmptyState from "../components/common/EmptyState";

export default function NotFound() {
  return (
    <div className="selah-card">
      <EmptyState
        icon="bi-compass"
        title="This page is not in the plan"
        action={
          <Link to="/" className="btn btn-selah">
            Back to today
          </Link>
        }
      >
        The link may be old, or the page may have moved.
      </EmptyState>
    </div>
  );
}
