import { useNavigate } from "react-router-dom";
import { newRoomId } from "../lib/user";

export default function Home() {
  const navigate = useNavigate();
  return (
    <div className="home">
      <h1>Livespace</h1>
      <p>Draw together in real time. Create a room and share the link.</p>
      <button className="primary" onClick={() => navigate(`/room/${newRoomId()}`)}>
        Create room
      </button>
    </div>
  );
}
