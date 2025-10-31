import axios from "axios";

const API = axios.create({
  baseURL: `${import.meta.env.VITE_APP_URI_API}/api`, // backend ka base URL
});

export default API;
