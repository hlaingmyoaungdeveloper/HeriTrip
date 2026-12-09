import { mockSellerProducts } from "@/lib/mock-products";
import { PriceDisplay } from "./price-display";

export function MockProductCatalog({ sellerName }: { sellerName: string }) {
  return (
    <section className="mock-product-catalog" aria-labelledby="mock-products-title">
      <div className="section-head">
        <div>
          <span className="seller-sample-badge">Sample data</span>
          <h2 id="mock-products-title">Product catalog preview</h2>
          <p>Example listings for {sellerName}. Add a product to replace this preview.</p>
        </div>
      </div>
      <div className="table-scroll">
        <table className="seller-data-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Category</th>
              <th>Seller</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {mockSellerProducts.map((product) => (
              <tr key={product.id}>
                <td>
                  <strong>{product.name}</strong>
                  <small className="mock-product-description">
                    {product.description}
                  </small>
                </td>
                <td>{product.category}</td>
                <td>
                  {product.shop.name}
                  {product.shop.region ? ` · ${product.shop.region}` : ""}
                </td>
                <td><PriceDisplay price={product.price} compact /></td>
                <td>{product.stock}</td>
                <td>
                  <span
                    className="admin-status-badge"
                    data-status={product.status.toLowerCase()}
                  >
                    {product.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
