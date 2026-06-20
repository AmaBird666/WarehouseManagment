import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { getProducts, Product } from "../../api/productsApi";
import {
  getForecastHistoryItem,
  getProductForecast,
  listForecastHistory,
  ForecastHistoryItem,
  ProductForecast
} from "../../api/forecastApi";
import { Modal } from "../../components/Modal";
import { useWarehouse } from "../../contexts/WarehouseContext";

function formatDate(value: string): string {
  const d = new Date(value);
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

function formatDateTime(value: string): string {
  const d = new Date(value);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
}

export function ForecastPage() {
  const { warehouseId } = useWarehouse();
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<number | "">("");
  const [days, setDays] = useState(30);
  const [windowDays, setWindowDays] = useState(14);
  const [forecast, setForecast] = useState<ProductForecast | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [history, setHistory] = useState<ForecastHistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  async function ensureProductsLoaded() {
    if (products.length > 0) return;
    try {
      const data = await getProducts();
      setProducts(data);
    } catch (err) {
      console.error(err);
      setError("Не удалось загрузить список товаров");
    }
  }

  useEffect(() => {
    // при смене склада сбрасываем выбранный товар/прогноз и подтягиваем новый список товаров
    setError(null);
    setForecast(null);
    setSelectedProductId("");
    setHistory([]);
    setHistoryError(null);
    setHistoryOpen(false);
    setProducts([]);
    ensureProductsLoaded();
  }, [warehouseId]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedProductId) {
      setError("Выберите товар");
      return;
    }
    try {
      setLoading(true);
      setError(null);
      await ensureProductsLoaded();
      const data = await getProductForecast(selectedProductId, days, windowDays);
      setForecast(data);
    } catch (err) {
      console.error(err);
      setError("Не удалось получить прогноз");
    } finally {
      setLoading(false);
    }
  };

  const openHistory = async () => {
    setHistoryOpen(true);
    setHistoryError(null);
    try {
      setHistoryLoading(true);
      await ensureProductsLoaded();
      const items = await listForecastHistory({ limit: 50 });
      setHistory(items);
    } catch (err) {
      console.error(err);
      setHistoryError("Не удалось загрузить историю прогнозов");
    } finally {
      setHistoryLoading(false);
    }
  };

  const loadHistoryItem = async (id: number) => {
    try {
      setHistoryError(null);
      setLoading(true);
      const detail = await getForecastHistoryItem(id);
      setSelectedProductId(detail.product_id);
      setDays(detail.days);
      setWindowDays(detail.window_days);
      setForecast({
        product_id: detail.product_id,
        days: detail.days,
        window_days: detail.window_days,
        average_daily_outbound: detail.average_daily_outbound,
        total_expected: detail.total_expected,
        points: detail.points
      });
      setHistoryOpen(false);
    } catch (err) {
      console.error(err);
      setHistoryError("Не удалось открыть выбранный прогноз");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section>
      <h1 className="page-title">Прогноз потребностей</h1>
      <p className="text-muted">
        Прогноз строится по истории продаж (модель Prophet) с учётом тренда и сезонности; после расчёта
        отображаются сводка, график и таблица по дням.
      </p>

      <form className="toolbar" onSubmit={handleSubmit}>
        <select
          className="select"
          value={selectedProductId}
          onChange={async (event) => {
            const value = event.target.value;
            await ensureProductsLoaded();
            setSelectedProductId(value ? Number(value) : "");
          }}
          onFocus={ensureProductsLoaded}
        >
          <option value="">Выберите товар</option>
          {products.map((product) => (
            <option key={product.id} value={product.id}>
              {product.name}
            </option>
          ))}
        </select>

        <label className="toolbar-group">
          <span>Горизонт (дней):</span>
          <input
            className="input"
            type="number"
            min={1}
            value={days}
            onChange={(event) => setDays(Number(event.target.value) || 1)}
          />
        </label>

        <label className="toolbar-group">
          <span>Окно истории (дней):</span>
          <input
            className="input"
            type="number"
            min={1}
            value={windowDays}
            onChange={(event) => setWindowDays(Number(event.target.value) || 1)}
          />
        </label>

        <button className="button" type="submit">
          Рассчитать
        </button>

        <button className="button button-ghost" type="button" onClick={openHistory}>
          История прогнозов
        </button>
      </form>

      {error && <div className="alert alert-error">{error}</div>}

      {loading && <p className="text-muted">Расчёт прогноза…</p>}

      {forecast && (
        <ForecastResults forecast={forecast} formatDate={formatDate} />
      )}

      {!forecast && !loading && (
        <p className="text-muted">
          Выберите товар и параметры, затем нажмите «Рассчитать», чтобы увидеть прогноз.
        </p>
      )}

      <Modal title="История прогнозов" isOpen={historyOpen} onClose={() => setHistoryOpen(false)}>
        {historyError && <div className="alert alert-error">{historyError}</div>}
        {historyLoading ? (
          <p className="text-muted">Загрузка…</p>
        ) : history.length === 0 ? (
          <p className="text-muted">История пуста.</p>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Дата</th>
                  <th>Товар</th>
                  <th>Параметры</th>
                  <th>Сумма</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {history.map((h) => {
                  const productName =
                    products.find((p) => p.id === h.product_id)?.name ?? `#${h.product_id}`;
                  return (
                    <tr key={h.id}>
                      <td>{formatDateTime(h.created_at)}</td>
                      <td>{productName}</td>
                      <td>
                        {h.days} дн., окно {h.window_days} дн.
                      </td>
                      <td>{h.total_expected.toFixed(2)}</td>
                      <td>
                        <div className="table-actions">
                          <button
                            className="button button-small"
                            type="button"
                            onClick={() => loadHistoryItem(h.id)}
                          >
                            Открыть
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </section>
  );
}

function ForecastResults({
  forecast,
  formatDate
}: {
  forecast: ProductForecast;
  formatDate: (value: string) => string;
}) {
  const chartData = useMemo(
    () =>
      forecast.points.map((p) => ({
        dateLabel: formatDate(p.date),
        quantity: Math.max(0, p.expected_quantity)
      })),
    [forecast.points, formatDate]
  );

  return (
    <>
      <div className="forecast-summary table-wrapper" style={{ marginTop: "1rem" }}>
        <div style={{ padding: "0.75rem 0.9rem" }}>
          <div className="text-muted">
            Среднесуточный расход (по истории продаж):{" "}
            <strong>{forecast.average_daily_outbound.toFixed(2)}</strong>
          </div>
          <div className="text-muted">
            Ожидаемое суммарное потребление за {forecast.days} дн.:{" "}
            <strong>{forecast.total_expected.toFixed(2)}</strong>
          </div>
        </div>
      </div>

      <div className="forecast-chart-wrap table-wrapper" style={{ marginTop: "1rem" }}>
        <h2 className="forecast-chart-title">График прогноза</h2>
        <p className="text-muted forecast-chart-caption">
          По оси X — даты, по оси Y — ожидаемое количество единиц товара в день (модель Prophet).
        </p>
        <div className="forecast-chart-inner">
          <ResponsiveContainer width="100%" height={340}>
            <LineChart
              data={chartData}
              margin={{ top: 8, right: 24, left: 8, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis
                dataKey="dateLabel"
                tick={{ fontSize: 11 }}
                interval="preserveStartEnd"
                angle={-35}
                textAnchor="end"
                height={70}
              />
              <YAxis
                tick={{ fontSize: 11 }}
                label={{
                  value: "Количество",
                  angle: -90,
                  position: "insideLeft",
                  style: { fontSize: 12 }
                }}
              />
              <Tooltip
                formatter={(value: number | string) => [
                  typeof value === "number" ? value.toFixed(2) : String(value),
                  "Ожидаемое кол-во"
                ]}
                labelFormatter={(label) => `Дата: ${label}`}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="quantity"
                name="Прогноз спроса"
                stroke="#2563eb"
                strokeWidth={2}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="table-wrapper" style={{ marginTop: "1rem" }}>
        <h2 className="forecast-chart-title" style={{ padding: "0.75rem 0.9rem 0", margin: 0 }}>
          Таблица прогноза
        </h2>
          <table className="data-table">
            <thead>
              <tr>
                <th>Дата</th>
                <th>Ожидаемое количество</th>
              </tr>
            </thead>
            <tbody>
              {forecast.points.map((point) => (
                <tr key={point.date}>
                  <td>{formatDate(point.date)}</td>
                  <td>{point.expected_quantity.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
      </div>
    </>
  );
}

