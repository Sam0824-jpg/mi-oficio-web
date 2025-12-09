"use client";

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useSession, getSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { User, Phone, MapPin, Briefcase, Facebook, Instagram, Calendar, ArrowLeft, Image as ImageIcon, MessageCircle, Clock, CreditCard, Trash2 } from "lucide-react";
import { signOut } from "next-auth/react";
import Link from "next/link";
import { optimizeImage } from "@/lib/utils";

interface UserProfile {
  id: number;
  name: string;
  email: string;
  role: string;
  createdAt: string;
}

interface OficioProfile {
  id: number;
  titulo: string;
  descripcion: string;
  telefono: string;
  direccionText: string | null;
  schedule: string | null;
  facebook: string | null;
  instagram: string | null;
  categories: { name: string; slug: string }[];
  fotos: { id: number; url: string }[];
  avgRating: number;
  paymentMethods: string[];
  reviewsVisible: boolean;
  reviews: {
    id: number;
    rating: number;
    ratingService: number;
    ratingPrice: number;
    ratingQuality: number;
    comentario: string | null;
    createdAt: string;
    author: { name: string };
  }[];
}

export default function PublicProfilePage() {
  const params = useParams();
  const router = useRouter();
  const { data: session, status } = useSession();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [oficio, setOficio] = useState<OficioProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await fetch(`/api/users/${params.id}`);
        
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
          setOficio(data.oficio);
        } else {
          setError('Usuario no encontrado.');
        }
      } catch (err) {
        console.error(err);
        setError('Error de conexión.');
      } finally {
        setLoading(false);
      }
    };

    if (params.id) {
      fetchProfile();
    }
  }, [params.id]);

  if (loading) {
    return (
      <div className="container mx-auto p-8 max-w-4xl flex justify-center items-center min-h-[50vh]">
        <div className="animate-pulse text-muted-foreground">Cargando perfil público...</div>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="container mx-auto p-8 max-w-4xl text-center">
        <p className="text-destructive mb-4">{error || 'Perfil no disponible'}</p>
        <Button asChild>
            <Link href="/">Volver al Inicio</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 md:p-8 max-w-4xl space-y-8">
      <div className="flex justify-between items-center mb-6">
        <Button variant="ghost" size="sm" asChild>
            <Link href="/" className="flex items-center gap-2">
                <ArrowLeft className="h-4 w-4" /> Volver
            </Link>
        </Button>

        {/* BOTÓN DE MENSAJE (Movido a la esquina superior derecha) */}
        {user && user.role === 'OWNER' && (
            <Button 
                onClick={async () => {
                    // Check client session first (fastest and synced with UserMenu)
                    if (session) {
                        // User is logged in
                    } else {
                        // Fallback to server check
                        const currentSession = await getSession();
                        if (!currentSession) {
                            router.push("/login");
                            return;
                        }
                    }

                    try {
                        const res = await fetch("/api/conversations", {
                            method: "POST",
                            headers: {
                                "Content-Type": "application/json",
                            },
                            body: JSON.stringify({ targetUserId: user.id })
                        });
                        if (res.ok) {
                            router.push("/messages");
                        }
                    } catch (error) {
                        console.error("Error starting chat", error);
                    }
                }}
                className="rounded-full gap-2 shadow-md"
                size="sm"
            >
                <MessageCircle className="h-4 w-4" /> Enviar Mensaje
            </Button>
        )}
      </div>

      {/* ENCABEZADO PRINCIPAL: INFORMACIÓN DEL NEGOCIO */}
      {user.role === 'OWNER' && oficio ? (
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
                <h1 className="text-4xl font-bold tracking-tight text-primary">{oficio.titulo}</h1>
                <p className="text-lg text-muted-foreground mt-1">
                    {oficio.categories.map(c => c.name).join(', ')}
                </p>
                {(oficio.reviewsVisible || (typeof window !== 'undefined' && localStorage.getItem('userId') === String(user.id))) && (
                    <div className="flex items-center gap-2 mt-2">
                        <div className="flex items-center gap-1 text-yellow-500 font-bold bg-yellow-50 px-2 py-1 rounded-md">
                            <span>★</span>
                            <span>{oficio.avgRating ? oficio.avgRating.toFixed(1) : "Nuevo"}</span>
                        </div>
                        <span className="text-muted-foreground text-sm">
                            ({oficio.reviews && oficio.reviews.length > 0 ? `${oficio.reviews.length} reseñas` : "Sin calificaciones"})
                        </span>
                    </div>
                )}
            </div>
            
            {/* BOTÓN DE MENSAJE (Eliminado de aquí) */}
        </div>
      ) : (
        // Fallback for non-owners or missing oficio (shouldn't happen often based on logic)
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">{user.name}</h1>
                <p className="text-muted-foreground">
                    {user.role === 'OWNER' ? 'Profesional Verificado' : 'Usuario de la Comunidad'}
                </p>
            </div>
        </div>
      )}

      {/* INFORMACIÓN DEL OFICIO (CONTENIDO) */}
      {user.role === 'OWNER' && oficio && (
        <Card className="rounded-3xl border-muted/60 shadow-lg overflow-hidden">
          <div className="h-32 bg-gradient-to-r from-primary/10 to-primary/5"></div>
          <CardHeader className="-mt-12 relative z-10 pb-0">
             {/* Icono del oficio */}
            <div className="flex justify-between items-end">
                <div className="bg-background p-2 rounded-2xl shadow-sm inline-block">
                    <div className="h-20 w-20 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                        <Briefcase className="h-10 w-10" />
                    </div>
                </div>
            </div>
            
            {/* INFORMACIÓN DEL USUARIO (MovidA AQUÍ ABAJO) */}


          </CardHeader>
          <CardContent className="space-y-8">
            
            <div className="space-y-2">
              <h3 className="font-semibold text-lg">Sobre Nosotros</h3>
              <p className="text-muted-foreground leading-relaxed">
                {oficio.descripcion}
              </p>
            </div>



            {oficio.schedule && (
                <div className="space-y-3">
                    <h3 className="font-semibold text-lg flex items-center gap-2">
                        <Clock className="h-5 w-5 text-primary" /> Horarios de Atención
                    </h3>
                    <div className="p-4 bg-muted/30 rounded-2xl space-y-2">
                        {(() => {
                            try {
                                const schedule = JSON.parse(oficio.schedule);
                                const daysMap: Record<string, string> = {
                                    mon: "Lunes", tue: "Martes", wed: "Miércoles", thu: "Jueves", fri: "Viernes", sat: "Sábado", sun: "Domingo"
                                };
                                const daysOrder = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
                                
                                return daysOrder.map(dayKey => {
                                    const day = schedule[dayKey];
                                    if (!day) return null;
                                    return (
                                        <div key={dayKey} className="flex justify-between text-sm">
                                            <span className="font-medium">{daysMap[dayKey]}</span>
                                            <span className="text-muted-foreground">
                                                {day.active ? `${day.open} - ${day.close}` : "Cerrado"}
                                            </span>
                                        </div>
                                    );
                                });
                            } catch (e) {
                                return <p className="text-sm text-muted-foreground">Horario no disponible</p>;
                            }
                        })()}
                    </div>
                </div>
            )}
            
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-3">
                <h3 className="font-semibold text-lg flex items-center gap-2">
                    <Phone className="h-5 w-5 text-primary" /> Contacto
                </h3>
                <div className="p-4 bg-muted/30 rounded-2xl">
                    <p className="font-medium text-lg">{oficio.telefono}</p>
                    <p className="text-sm text-muted-foreground mt-1">Llama para cotizar o agendar cita</p>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-semibold text-lg flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-primary" /> Ubicación
                </h3>
                <div className="p-4 bg-muted/30 rounded-2xl">
                    <p className="font-medium">{oficio.direccionText || 'Servicio a domicilio / Sin ubicación física'}</p>
                </div>
              </div>
              
              {oficio.paymentMethods && oficio.paymentMethods.length > 0 && (
                <div className="space-y-3 col-span-2 md:col-span-1">
                    <h3 className="font-semibold text-lg flex items-center gap-2">
                        <CreditCard className="h-5 w-5 text-primary" /> Métodos de Pago
                    </h3>
                    <div className="flex flex-wrap gap-2">
                        {oficio.paymentMethods.map(method => (
                            <span key={method} className="bg-green-50 text-green-700 px-3 py-1 rounded-full text-sm border border-green-200 font-medium">
                                {method}
                            </span>
                        ))}
                    </div>
                </div>
              )}
            </div>

            {(oficio.facebook || oficio.instagram) && (
                <div className="space-y-3">
                    <h3 className="font-semibold text-lg">Redes Sociales</h3>
                    <div className="flex gap-4">
                        {oficio.facebook && (
                        <Link href={oficio.facebook} target="_blank" className="group flex items-center gap-2 px-4 py-2 rounded-full border border-blue-200 bg-blue-50/50 hover:bg-blue-100 hover:border-blue-300 text-blue-700 transition-all duration-300">
                            <Facebook className="h-4 w-4 text-blue-600" />
                            <span className="text-sm font-medium">Facebook</span>
                        </Link>
                        )}
                        
                        {oficio.instagram && (
                        <Link href={oficio.instagram} target="_blank" className="group flex items-center gap-2 px-4 py-2 rounded-full border border-pink-200 bg-pink-50/50 hover:bg-pink-100 hover:border-pink-300 text-pink-700 transition-all duration-300">
                            <Instagram className="h-4 w-4 text-pink-600" />
                            <span className="text-sm font-medium">Instagram</span>
                        </Link>
                        )}
                    </div>
                </div>
            )}

            {/* GALERÍA DE TRABAJOS */}
            {oficio.fotos && oficio.fotos.length > 0 && (
                <div className="space-y-4">
                    <h3 className="font-semibold text-lg flex items-center gap-2">
                        <ImageIcon className="h-5 w-5 text-primary" /> Galería de Trabajos
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {oficio.fotos.map((foto) => (
                            <div key={foto.id} className="group relative aspect-square rounded-xl overflow-hidden border bg-muted shadow-sm hover:shadow-md transition-all">
                                <img src={optimizeImage(foto.url, 500)} alt="Trabajo realizado" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* SECCIÓN DE CALIFICACIONES */}
            {(oficio.reviewsVisible || (typeof window !== 'undefined' && localStorage.getItem('userId') === String(user.id))) ? (
                <div className="border-t pt-8 mt-8">
                    <h3 className="font-semibold text-xl mb-6">
                        Calificaciones y Reseñas
                        {!oficio.reviewsVisible && (
                            <span className="ml-2 text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full">
                                (Visible solo para ti)
                            </span>
                        )}
                    </h3>
                    
                    {/* Formulario de Reseña (Solo si es un perfil profesional) */}
                    {user.role === 'OWNER' && (
                        <div className="bg-secondary/10 p-6 rounded-2xl mb-8">
                            <h4 className="font-medium mb-4">Calificar a este profesional</h4>
                            <ReviewForm oficioId={oficio.id} onReviewSubmitted={() => window.location.reload()} />
                        </div>
                    )}

                    {/* Lista de Reseñas */}
                    <div className="space-y-6">
                        {oficio.reviews && oficio.reviews.length > 0 ? (
                            oficio.reviews.map((review) => (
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
                                        <span className="flex items-center gap-1">Servicio: <b className="text-foreground">{review.ratingService}</b></span>
                                        <span className="flex items-center gap-1">Precio: <b className="text-foreground">{review.ratingPrice}</b></span>
                                        <span className="flex items-center gap-1">Calidad: <b className="text-foreground">{review.ratingQuality}</b></span>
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
                                <p>Aún no hay reseñas. ¡Sé el primero en opinar!</p>
                            </div>
                        )}
                    </div>
                </div>
            ) : (
                <div className="border-t pt-8 mt-8 text-center py-12 bg-muted/10 rounded-3xl">
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-muted mb-4">
                        <span className="text-2xl">🔒</span>
                    </div>
                    <h3 className="font-semibold text-lg">Reseñas Privadas</h3>
                    <p className="text-muted-foreground mt-2">
                        El profesional ha decidido mantener sus calificaciones en privado.
                    </p>
                </div>
            )}

            {/* INFORMACIÓN DEL USUARIO (MovidA AQUÍ AL FINAL) */}
            <div className="mt-8 pt-8 border-t border-border/40">
                <div className="flex items-center gap-3 bg-secondary/5 p-4 rounded-2xl">
                    <div className="h-12 w-12 rounded-full bg-secondary flex items-center justify-center text-secondary-foreground shrink-0">
                        <User className="h-6 w-6" />
                    </div>
                    <div>
                        <p className="text-sm font-medium text-muted-foreground">Perfil gestionado por:</p>
                        <p className="font-bold text-lg">{user.name}</p>
                    </div>
                    <div className="ml-auto flex items-center gap-2 text-xs text-muted-foreground bg-background border border-border/50 px-3 py-1.5 rounded-full shadow-sm">
                        <Calendar className="h-3.5 w-3.5" />
                        <span>Miembro desde {new Date(user.createdAt).toLocaleDateString()}</span>
                    </div>
                </div>
            </div>

            {/* DELETE ACCOUNT BUTTON */}
            {(session?.user?.id === String(user.id) || session?.user?.email === user.email) && (
                <div className="mt-4 flex justify-center opacity-80 hover:opacity-100 transition-opacity">
                    <Button 
                        variant="ghost" 
                        className="text-red-500 hover:text-red-600 hover:bg-red-50 text-xs"
                        onClick={async () => {
                            if (confirm("¿Estás seguro de que quieres eliminar tu cuenta permanentemente? Esta acción no se puede deshacer.")) {
                                try {
                                    const res = await fetch('/api/users/me', { method: 'DELETE' });
                                    if (res.ok) {
                                        await signOut({ callbackUrl: '/' });
                                    } else {
                                        alert("Error al eliminar la cuenta.");
                                    }
                                } catch (e) {
                                    console.error(e);
                                    alert("Error de conexión.");
                                }
                            }
                        }}
                    >
                        <Trash2 className="h-3 w-3 mr-2" />
                        Eliminar mi cuenta
                    </Button>
                </div>
            )}

          </CardContent>
        </Card>
      )}

      {user.role === 'OWNER' && !oficio && (
        <Card className="rounded-3xl border-dashed">
          <CardContent className="p-12 text-center text-muted-foreground">
            <Briefcase className="h-12 w-12 mx-auto mb-4 opacity-20" />
            <p>Este profesional aún no ha completado la información de su negocio.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function ReviewForm({ oficioId, onReviewSubmitted }: { oficioId: number, onReviewSubmitted: () => void }) {
    const [loading, setLoading] = useState(false);
    const [ratings, setRatings] = useState({ service: 0, price: 0, quality: 0 });
    const [comment, setComment] = useState("");
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const router = useRouter(); // Import useRouter at top level if not already there, or pass it down

    useEffect(() => {
        const token = localStorage.getItem('token');
        setIsAuthenticated(!!token);
    }, []);

    const handleSubmit = async () => {
        if (ratings.service === 0 || ratings.price === 0 || ratings.quality === 0) {
            alert("Por favor califica todos los aspectos.");
            return;
        }

        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                alert("Debes iniciar sesión para calificar.");
                return;
            }

            const res = await fetch('/api/reviews', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    oficioId,
                    ratingService: ratings.service,
                    ratingPrice: ratings.price,
                    ratingQuality: ratings.quality,
                    comentario: comment
                })
            });

            if (res.ok) {
                onReviewSubmitted();
            } else {
                alert("Error al enviar la reseña.");
            }
        } catch (error) {
            console.error(error);
            alert("Error de conexión.");
        } finally {
            setLoading(false);
        }
    };

    const StarRating = ({ label, value, onChange }: { label: string, value: number, onChange: (v: number) => void }) => (
        <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">{label}</span>
            <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                    <button 
                        key={star} 
                        onClick={() => onChange(star)}
                        className={`text-lg ${star <= value ? 'text-yellow-500' : 'text-gray-300'}`}
                    >
                        ★
                    </button>
                ))}
            </div>
        </div>
    );

    if (!isAuthenticated) {
        return (
            <div className="text-center py-6 space-y-3 bg-background/50 rounded-xl border border-dashed">
                <p className="text-sm text-muted-foreground">Inicia sesión para compartir tu opinión</p>
                <Button onClick={() => window.location.href = '/login'} variant="outline" className="rounded-full">
                    Iniciar Sesión
                </Button>
            </div>
        );
    }

    return (
        <div className="space-y-4 max-w-md">
            <div className="space-y-2">
                <StarRating label="Servicio y Atención" value={ratings.service} onChange={(v) => setRatings({...ratings, service: v})} />
                <StarRating label="Precio" value={ratings.price} onChange={(v) => setRatings({...ratings, price: v})} />
                <StarRating label="Calidad" value={ratings.quality} onChange={(v) => setRatings({...ratings, quality: v})} />
            </div>
            <textarea 
                className="w-full p-3 rounded-lg border text-sm" 
                placeholder="Escribe un comentario (opcional)..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
            />
            <Button onClick={handleSubmit} disabled={loading} className="w-full">
                {loading ? "Enviando..." : "Enviar Calificación"}
            </Button>
        </div>
    );
}
