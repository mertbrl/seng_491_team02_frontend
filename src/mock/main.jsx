import React from "react";
import { createRoot } from "react-dom/client";
import App from "./MockApp.jsx";
import "./mock.css";

createRoot(document.getElementById("root")).render(<App />);
