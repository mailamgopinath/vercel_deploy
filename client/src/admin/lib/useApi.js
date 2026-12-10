// Loads data from the API and keeps track of loading / error.
//   const { data, loading, error, reload } = useApi("/admin/orders");
import { useCallback, useEffect, useRef, useState } from "react";
import api, { errorMessage } from "../../api";

export function useApi(url, params) {
  const [state, setState] = useState({ data: null, loading: true, error: "" });
  const latest = useRef(0); // ignore answers that arrive after a newer request
  const key = JSON.stringify(params || {});

  const reload = useCallback(() => {
    const mine = ++latest.current;
    return api
      .get(url, { params: JSON.parse(key) })
      .then((response) => {
        if (mine === latest.current) setState({ data: response.data, loading: false, error: "" });
      })
      .catch((error) => {
        if (mine === latest.current) setState((s) => ({ ...s, loading: false, error: errorMessage(error) }));
      });
  }, [url, key]);

  useEffect(() => {
    setState({ data: null, loading: true, error: "" });
    reload();
  }, [reload]);

  return { ...state, reload };
}
