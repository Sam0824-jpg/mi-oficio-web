import type { OficioProfile } from "@/components/oficio/types";

export function OficioDashboardReviews({ reviews }: { reviews: OficioProfile["reviews"] }) {
  return (
    <div className="flex flex-col gap-6 mt-6">
      <div className="pt-8 border-t">
        <h3 className="font-semibold text-xl mb-6">Mis Calificaciones y Reseñas</h3>
        <div className="space-y-6">
          {reviews && reviews.length > 0 ? (
            reviews.map((review) => (
              <div key={review.id} className="border-b pb-6 last:border-0 last:pb-0">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <p className="font-semibold">{review.author.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(review.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 bg-yellow-50 text-yellow-700 px-2 py-1 rounded-lg text-sm font-bold">
                    <span>★</span> {review.rating}
                  </div>
                </div>

                <div className="flex gap-4 text-xs text-muted-foreground mb-3">
                  <span className="flex items-center gap-1">
                    Servicio: <b className="text-foreground">{review.ratingService}</b>
                  </span>
                  <span className="flex items-center gap-1">
                    Precio: <b className="text-foreground">{review.ratingPrice}</b>
                  </span>
                  <span className="flex items-center gap-1">
                    Calidad: <b className="text-foreground">{review.ratingQuality}</b>
                  </span>
                </div>

                {review.comentario && (
                  <p className="text-sm text-muted-foreground bg-muted/20 p-3 rounded-lg">
                    &quot;{review.comentario}&quot;
                  </p>
                )}
              </div>
            ))
          ) : (
            <div className="text-center text-muted-foreground py-8 bg-secondary/5 rounded-2xl border border-dashed">
              <p>Aún no has recibido reseñas.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
