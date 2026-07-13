import { Link } from "react-router-dom";
import type { Car } from "../types";
import { imageUrl, formatPrice } from "../api";

export default function CarCard({ car, index = 0 }: { car: Car; index?: number }) {
  return (
    <Link
      to={`/carro/${car.slug}`}
      className="card"
      style={{ animationDelay: `${Math.min(index, 8) * 55}ms` }}
    >
      <div className="card-media">
        {car.categoria && <span className="card-tag">{car.categoria}</span>}
        <img
          src={imageUrl(car.imagem_arquivo)}
          alt={`${car.montadora} ${car.modelo}`}
          loading="lazy"
          onError={(e) => (e.currentTarget.style.opacity = "0.2")}
        />
      </div>
      <div className="card-body">
        <div className="card-brand">{car.montadora}</div>
        <div className="card-title">{car.modelo}</div>
        <div className="card-specs">
          {car.potencia_cv && <span className="spec-chip">{car.potencia_cv} cv</span>}
          {car.cambio && <span className="spec-chip">{car.cambio}</span>}
          {car.consumo && <span className="spec-chip">{car.consumo}</span>}
        </div>
        <div className="card-foot">
          <div className="price">
            {formatPrice(car.preco_a_partir_rs)}
            <small>a partir de · {car.ano ?? ""}</small>
          </div>
          <span className="btn btn-primary">Ver ›</span>
        </div>
      </div>
    </Link>
  );
}
