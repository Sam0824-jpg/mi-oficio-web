import React from 'react';

export default function PrivacyPage() {
  return (
    <div className="container mx-auto px-4 py-12 max-w-4xl">
      <h1 className="text-3xl font-bold mb-6">Política de Privacidad</h1>
      
      <div className="prose dark:prose-invert max-w-none space-y-6">
        <p>Última actualización: {new Date().toLocaleDateString()}</p>

        <section>
          <h2 className="text-xl font-semibold mb-3">1. Introducción</h2>
          <p>
            Bienvenido a FyNe (&quot;nosotros&quot;, &quot;nuestro&quot;). Respetamos su privacidad y nos comprometemos a proteger sus datos personales. 
            Esta política de privacidad le informará sobre cómo cuidamos sus datos personales cuando visita nuestro sitio web y le informará sobre sus derechos de privacidad.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">2. Los datos que recopilamos</h2>
          <p>
            Podemos recopilar, usar, almacenar y transferir diferentes tipos de datos personales sobre usted, que hemos agrupado de la siguiente manera:
          </p>
          <ul className="list-disc pl-6 mt-2 space-y-2">
            <li><strong>Datos de Identidad:</strong> incluye nombre, apellidos, nombre de usuario o identificador similar.</li>
            <li><strong>Datos de Contacto:</strong> incluye dirección de correo electrónico y números de teléfono.</li>
            <li><strong>Datos Técnicos:</strong> incluye dirección IP, datos de inicio de sesión, tipo y versión del navegador.</li>
            <li><strong>Datos de Perfil:</strong> incluye su nombre de usuario y contraseña, compras o pedidos realizados por usted.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">3. Cómo usamos sus datos personales</h2>
          <p>
            Solo usaremos sus datos personales cuando la ley lo permita. Lo más habitual es que utilicemos sus datos personales en las siguientes circunstancias:
          </p>
          <ul className="list-disc pl-6 mt-2 space-y-2">
            <li>Para registrarlo como nuevo cliente o profesional.</li>
            <li>Para procesar y entregar sus pedidos o servicios.</li>
            <li>Para gestionar nuestra relación con usted.</li>
            <li>Para permitirle participar en funciones interactivas de nuestro servicio.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">4. Seguridad de los datos</h2>
          <p>
            Hemos implementado medidas de seguridad adecuadas para evitar que sus datos personales se pierdan accidentalmente, se utilicen o se acceda a ellos de forma no autorizada, se alteren o se divulguen.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">5. Sus derechos legales</h2>
          <p>
            Bajo ciertas circunstancias, tiene derechos bajo las leyes de protección de datos en relación con sus datos personales, incluyendo el derecho a solicitar acceso, corrección, borrado, restricción, transferencia de sus datos personales o retirar el consentimiento.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">6. Contacto</h2>
          <p>
            Si tiene alguna pregunta sobre esta política de privacidad, por favor contáctenos a través de nuestro formulario de contacto o enviando un correo a contacto@fyne.com.
          </p>
        </section>
      </div>
    </div>
  );
}
