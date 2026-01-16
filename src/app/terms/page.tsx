import React from 'react';

export default function TermsPage() {
  return (
    <div className="container mx-auto px-4 py-12 max-w-4xl">
      <h1 className="text-3xl font-bold mb-6">Términos y Condiciones</h1>
      
      <div className="prose dark:prose-invert max-w-none space-y-6">
        <p>Última actualización: {new Date().toLocaleDateString()}</p>

        <section>
          <h2 className="text-xl font-semibold mb-3">1. Aceptación de los Términos</h2>
          <p>
            Al acceder y utilizar FyNe, usted acepta estar sujeto a estos Términos y Condiciones. Si no está de acuerdo con alguna parte de estos términos, no podrá acceder al servicio.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">2. Uso del Servicio</h2>
          <p>
            Usted se compromete a utilizar el servicio solo para fines legales y de acuerdo con estos Términos. Se prohíbe cualquier uso que viole las leyes locales, nacionales o internacionales aplicables.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">3. Cuentas</h2>
          <p>
            Cuando crea una cuenta con nosotros, debe proporcionarnos información precisa, completa y actual. El incumplimiento de esto constituye una violación de los Términos, lo que puede resultar en la terminación inmediata de su cuenta.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">4. Propiedad Intelectual</h2>
          <p>
            El servicio y su contenido original, características y funcionalidad son y seguirán siendo propiedad exclusiva de FyNe y sus licenciantes.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">5. Cambios</h2>
          <p>
            Nos reservamos el derecho, a nuestra sola discreción, de modificar o reemplazar estos Términos en cualquier momento. Si una revisión es material, intentaremos proporcionar un aviso de al menos 30 días antes de que entren en vigor los nuevos términos.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">6. Contacto</h2>
          <p>
            Si tiene alguna pregunta sobre estos Términos, por favor contáctenos.
          </p>
        </section>
      </div>
    </div>
  );
}
