# Manual de diseño de MARSYS

MARSYS es una herramienta de trabajo de la Facultad de Ciencias del Mar de la UCN. La interfaz debe ayudar a cada persona a encontrar su módulo, entender el estado del trabajo y actuar con claridad. Las vistas públicas, el selector de rol y el panel comparten la paleta institucional; el formulario de acceso conserva su diseño actual.

## Bandeja y navegación

- **Escritorio.** La navegación principal queda a la izquierda. La cabecera del contenido indica la ubicación con migas de pan. La vista comienza con un título, el contexto que corresponda y hasta una acción principal por bloque.
- **Móvil.** El botón Menú abre la navegación. La lista de módulos puede desplazarse sin mover Mi cuenta del pie. El rol activo se puede leer con el menú cerrado.
- **Mi cuenta.** La entrada queda en el pie del lateral y muestra el rol debajo del nombre. Dentro del menú, quien tiene un solo rol ve su nombre sin control desplegable; quien tiene varios abre la lista desde esa misma línea y ve el rol vigente primero, marcado como "En uso". Las alternativas aparecen debajo en un desplegable anclado al rol. Elegir otro pide confirmación antes de aplicarlo. El menú conserva los controles de Tema e Idioma y separa Cerrar sesión al final. Cerrar sesión muestra una transición breve mientras se elimina la sesión y luego lleva al login.
- **Preferencias.** El interruptor Modo oscuro usa sol y luna como iconos de línea y mantiene una etiqueta estable. La primera visita sigue la preferencia del sistema y una elección explícita se conserva. El idioma muestra Español y English como dos opciones visibles con una sola selección. Usar los nombres de los idiomas, con texto y estado perceptibles por teclado y lector de pantalla.
- **Cambio de rol.** Usar la misma lista de selección de roles que aparece al iniciar una sesión con varios roles. En Mi cuenta, mantener activo el rol actual mientras se revisa la lista y aplicar otro solo tras confirmación explícita. Conservar la vista si sigue disponible; si requiere otro permiso, volver a Inicio con un aviso. Los permisos siguen verificados por el servidor. Configuración institucional pertenece a Administración.

La lista de roles se ajusta a sus opciones y evita un segundo scroll cuando cabe en el viewport. En pantallas bajas, si requiere desplazamiento, debe contenerlo en el propio selector sin trasladarlo al panel de cuenta o a la página.

La distribución facilita distinguir la navegación de trabajo de las preferencias personales y reserva espacio para listados y expedientes. Los detalles de interacción están en [Menú de cuenta](docs/account-menu.md).

## Paleta aprobada

Claro con acento verde petróleo. Oscuro con superficies gris ceniza y acento lavanda. La fuente de los valores es [globals.css](src/app/globals.css). Las vistas de producto usan `.institutional-theme`; el formulario de acceso conserva su tratamiento visual actual y la preferencia de tema la gestiona `next-themes`. La ilustración del login conserva sus tonos marinos originales mediante tokens `--illustration-login-*`, aislados de las sobrescrituras institucionales. En escritorio se extiende detrás de la sección de acceso, que usa superficies translúcidas, pero no atraviesa visualmente la tarjeta de ingreso. La ruta pública mantiene visible el login mientras revisa en segundo plano si ya existe una sesión.

| Uso | Token | Claro | Oscuro |
|---|---|---|---|
| Fondo de la vista | `--background` | `#EEF3F5` | `#1B1C1E` |
| Paneles y diálogos | `--card` | `#FFFFFF` | `#242527` |
| Superficie de apoyo | `--muted` | `#F5F8F9` | `#2D2E30` |
| Texto principal | `--foreground` | `#142B41` | `#F2F1F0` |
| Texto secundario | `--muted-foreground` | `#526978` | `#BABBC0` |
| Acción principal | `--primary` / `--primary-foreground` | `#075E66` / `#FFFFFF` | `#C9B9EA` / `#24202B` |
| Selección | `--selection` | `#DFEFEE` | `#393340` |
| Borde de control y foco | `--control` / `--focus` | `#768B97` / `#0A6B75` | `#84858A` / `#DDCEF9` |
| Skeleton | `--skeleton` | `#DFE6E9` | `#38393C` |
| Capas modales | `--overlay` | `rgba(20, 43, 65, 0.55)` | `rgba(10, 11, 13, 0.72)` |
| Series de gráficos | `--chart-series-*` | Paleta institucional definida en tokens | Variaciones ceniza y lavanda definidas en tokens |

Usar la proporción 60/30/10 como referencia visual. Los fondos dominan, las superficies de apoyo agrupan y el acento marca acciones o selección. Consumir los tokens mediante clases semánticas en lugar de valores directos. Éxito, advertencia, peligro e información tienen sus propios pares de texto y superficie. Un estado se reconoce por su etiqueta y, cuando corresponda, por un icono además del color.

Las alertas presupuestarias usan el estado de peligro desde que se alcanza el umbral de advertencia, con etiqueta e icono además del rojo. Antes del umbral usan advertencia. El porcentaje actual representa presupuesto asignado frente al total, por lo que no se presenta como gasto pagado.

En `.institutional-theme`, `secondary` es una superficie de apoyo y `accent` representa la superficie de selección; sus tonos son suaves y no sirven como color de primer plano. No usar `text-secondary` ni `text-accent` para texto o iconos. Sobre esas superficies, usar `text-secondary-foreground` o `text-accent-foreground`. Para iconos y texto de estado, usar el par semántico correspondiente (`success`, `warning`, `danger` o `info`); para iconos neutrales, usar `primary`, `foreground` o `muted-foreground` según su jerarquía. Verificar que cada primer plano mantenga contraste suficiente en ambos temas.

## Tipografía, espacio y controles

- Usar Geist Sans y un tamaño base de 16 px para lectura. Como referencia para pantallas nuevas, usar 28–32 px para el título, 20 px para sección y 14 px para datos secundarios. Reservar la tipografía monoespaciada para información que se beneficie de ella.
- Separar con una escala de 4, 8, 12, 16, 24 y 32 px. Usar radios de 8 px en controles y 12 px en paneles como referencia. Dar más espacio entre secciones que entre elementos de un mismo grupo.
- Mantener áreas táctiles de al menos 44 px para acciones en móvil. Cada control tiene foco visible, etiqueta y estados predecibles. Usar iconos vectoriales de línea y conservar el acceso con teclado. Respetar la preferencia de movimiento reducido.
- La bienvenida tras autenticación muestra el nombre completo en su propia línea, el rol y tres capacidades concretas de ese perfil. Normalizar espacios repetidos y permitir que nombres largos se ajusten en varias líneas sin recortarlos. El panel de inicio se monta detrás y la bienvenida espera las tareas iniciales del rol: alertas, métricas, presupuesto, periodo académico y bandeja, según corresponda. Los términos pendientes se presentan antes de abrir el panel. La bienvenida sale con una transición de opacidad y escala de 240 ms; con movimiento reducido conserva solo la opacidad. No representa un porcentaje de progreso.
- El calamar se carga bajo demanda, se limita a escritorio en el login y pausa cuando queda fuera de vista. En escritorio, el fondo ilustrado se funde suavemente entre columnas y el calamar continúa bajo el velo translúcido de la sección de acceso. La tarjeta conserva una superficie opaca para mantener el contraste.
- Encuadrar el cuerpo, las aletas y los tentáculos del calamar debajo del mensaje de bienvenida. Reservar el velo entre columnas para la estela, de modo que la silueta se distinga completa en ambos temas. Los tentáculos comparten el movimiento del cuerpo y se curvan desde su unión. Si WebGL no está disponible o se solicita movimiento reducido, representar de forma estática el mismo modelo determinista de partículas, geometría, encuadre y paleta `--illustration-*` que usa la escena animada. Conservar también el orden de mezcla de las partículas; no reagruparlas por color ni crear una ilustración o paleta independiente. La ausencia de `IntersectionObserver` no debe dejar el espacio vacío.
- Una acción principal por vista o bloque de decisión, con verbo y objeto. Distinguir acciones secundarias y destructivas. Confirmar una acción destructiva cuando sus consecuencias no puedan deshacerse.

En las tarjetas de Inicio, usar 16 px para la etiqueta, 24 px para la cifra y 14 px para su descripción. Una cifra pendiente puede usar la superficie semántica de advertencia. Los errores usan la superficie de peligro, icono y acción visible. Mantener el fondo de tarjeta neutro para los indicadores sin alerta.

## Modelos base

Los modelos son referencias de composición. Cada módulo define sus datos, permisos, acciones y reglas del proceso. Reutilizar los componentes disponibles y extraer una variante común cuando haya coincidencia entre usos reales. Las series de gráfico usan exclusivamente `--chart-series-*`; no reutilizar colores de estado como decoración.

| Modelo | Estructura compartida | Ejemplo de adaptación |
|---|---|---|
| **Inicio por rol** | Periodo, prioridades, resumen y accesos frecuentes. | El Analista ve alertas presupuestarias arriba de indicadores e informes. Apoyo Docente prioriza la bandeja de solicitudes. |
| **Listado** | Cabecera, filtros pertinentes, resultados, paginación si aplica y estados de carga, vacío y error. | Justificaciones muestra estado, asignatura y fecha de inasistencia. Titulaciones distingue etapa, resultado y documentos. Al salir de una ficha y volver, procurar conservar la búsqueda, los filtros y la posición. |
| **Expediente** | Identificación, estado, próxima acción si aplica y detalle por secciones. | Una justificación reúne respaldo y resolución. Una titulación reúne etapa, resultado académico, documentos e historial. |

Buscar primero `DashboardPageHeader`, `SearchField`, `FilterTabs`, `PaginationControls`, `StatusBadge`, `Skeleton` y `Modal` / `FormModal`. Los formularios deben conservar los datos tras un error, indicar qué corregir y confirmar cuándo terminó la operación. Un formulario corto puede usar diálogo. Un proceso largo puede usar una vista con secciones.

Las alertas presupuestarias deben distinguir carga, ausencia de avisos y error. El indicador vigente representa presupuesto asignado frente al total para los destinatarios configurados. Si se añade caja, identificar su fuente y distinguir estimaciones de pagos realizados.

## Cabeceras y acciones del panel

- Componer las vistas con `DashboardPageHeader` para mantener un solo `h1`, título completo, contexto y acciones. Las acciones pasan debajo del título si falta espacio. Permitir que se ajusten el título y las etiquetas en ambos idiomas.
- Usar `Button` para acciones y `buttonStyles` cuando un enlace necesite esa apariencia. Elegir `primary` para la acción principal, `secondary` para alternativas, `tertiary` para acciones de menor peso y `danger` para confirmar una operación destructiva. Los botones de icono usan `size="icon"` y un nombre accesible traducido. El tamaño interactivo mínimo es 44 × 44 px.
- Alinear las acciones de cabecera a la derecha también cuando bajan a una segunda línea. Si hay varias, ordenar primero las secundarias y dejar la acción primaria al extremo derecho. Mantener el mismo orden en las cabeceras propias de secciones y tarjetas.
- La variante `tertiary` usa texto del token `primary` y mantiene fondo transparente para distinguir acciones como Cancelar sin competir con la acción primaria sólida. Las operaciones destructivas usan `danger`; no representar Eliminar solo como texto rojo.
- Asociar cada acción al bloque que modifica. Una descarga de resultados, como **Exportar historial** en Ayudantías, es secundaria y se coloca en la cabecera del historial. Verificar que la acción renderizada tenga borde o superficie según su variante, foco visible y estado deshabilitado perceptible. Usar utilidades existentes y evitar alias de clases cuya definición no esté en el sistema de estilos.
- Las nóminas para revisión docente muestran semestre, asignatura y NRC, con los campos necesarios para elegir en esa carga. La vista y el archivo mantienen el mismo alcance. Al cambiar el filtro, retirar la descarga anterior mientras se cargan los datos nuevos.
- Cuando un correo depende de una revisión, mostrar el resumen antes de la confirmación y ofrecer una acción explícita de envío después de confirmar. En la carga de Ayudantías, el resumen contiene las aprobadas y su desglose por mes. El estado del envío debe seguir visible al volver al detalle.

## Formularios y diálogos

- Usar `Input`, `Select` y `Textarea` de `FormControls` para entradas de texto, selección y texto largo. `EmailInput` y `DecimalInput` conservan la misma base y aplican las reglas de su tipo de dato. Preferir los controles nativos de casilla, opción y archivo con etiqueta visible y objetivo táctil suficiente.
- Usar `FormField` al asociar un campo con ayuda, indicación de campo opcional o validación. Aplicar al control los atributos que entrega el componente. En campos simples basta una etiqueta nativa asociada. Mantener una columna en móvil y agrupar campos relacionados con `fieldset` y `legend`.
- Mostrar validación al salir del campo. Al enviar, anunciar los errores, enfocar el primero y conservar los datos. Mientras se guarda, usar `Button loading` con una etiqueta que describa la operación y evitar envíos duplicados. Confirmar el resultado al terminar.
- Un skeleton ocupa el mismo bloque que está cargando y desaparece cuando esos datos quedan disponibles. Debe imitar los campos, filas o grupos del bloque real; no mostrar un esqueleto genérico junto a valores ya cargados. Si solo cargan opciones auxiliares, mostrar el skeleton en ese selector o lista, no sobre todo el formulario.
- Componer los formularios en página con los mismos controles. En un diálogo de edición, usar `FormModal`, una etiqueta traducida para cerrar y un pie con cancelar primero como acción terciaria y guardar al final como acción primaria. Para el botón externo al formulario, usar `type="submit"` y `form` con el identificador del formulario. Marcar la acción de cancelar con `data-modal-dismiss` para pasar por la confirmación de cambios sin guardar. Utilizar `Modal` para lectura y confirmaciones.
- Usar `FormModal` con ancho `2xl` como estándar. Reservar `lg` para formularios de una sección corta y `4xl` para varios grupos de datos o grillas que necesiten dos columnas. `full` y `6xl` se reservan para matrices de lectura o calendarios; no usarlos para formularios de captura. Las excepciones deben responder a la forma real del contenido.
- Diseñar las grillas de un diálogo según el ancho disponible del contenido. Los formularios `2xl` usan como máximo dos columnas; no aplicar breakpoints de pantalla para crear cuatro columnas estrechas dentro de un modal. Usar `min-w-0`, columnas `minmax(0, 1fr)` y controles `w-full` para que etiquetas y valores puedan ajustarse.
- Mantener cancelar y guardar en el pie del modal, fuera del área desplazable. El pie debe ser hermano del contenido del formulario; no usar `position: sticky` dentro del contenido porque puede cubrir campos al desplazarse.
- En cada importador, indicar junto al selector los tipos y extensiones aceptados y, cuando aplique, la codificación, las columnas, el separador y el tamaño máximo. El texto, `accept`, la validación del cliente y el validador del servidor deben describir y permitir el mismo formato. Mostrar la plantilla que corresponda cuando exista.
- Cuando dos regiones cargan por separado (por ejemplo, el destacado y el listado), reservar cada región con su propio skeleton de la forma final. Asociar los datos al filtro, semestre o rol vigente para no mostrar resultados anteriores mientras carga la selección nueva. Evitar anuncios de carga anidados que repitan el mismo estado.
- Componer los skeletons de página en el mismo orden vertical que la vista: cabecera y acciones, contexto o filtros y luego resultados. Elegir una estructura según el tipo de página (tabla, tarjetas, formulario, analítica o catálogo), reservar dimensiones similares y reemplazar solo la región que carga. Para opciones asíncronas dentro de un formulario, el skeleton ocupa el control correspondiente; desaparece al llegar los datos y nunca queda junto a valores ya cargados.
- En las transiciones de ruta del panel, elegir la variante del skeleton según la página solicitada; no mostrar una lista genérica para formularios, analítica, configuración o catálogos.
- Mantener títulos y acciones alcanzables al hacer zoom o traducir. Las grillas anchas que se lean en un diálogo deben ofrecer una lista equivalente al reducir el ancho. El horario de Asignaturas se agrupa por día en móvil y conserva la grilla semanal en escritorio.
- Si una página o diálogo concentra consultas, validación, transformación de datos y marcado, separar por responsabilidad. Extraer secciones con un propósito claro y mantener la lógica de dominio junto a su flujo.
- Revisar un módulo de producción al acercarse a 400 líneas. Si supera 500, separar las responsabilidades que puedan entenderse y probarse por separado, o dejar justificada su cohesión durante la revisión. No dividir solo para reducir líneas ni crear componentes con listas largas de props sin un límite funcional claro. Los archivos de traducciones, tokens globales y pruebas no siguen este umbral.

## Revisión de un cambio

- Identificar el modelo base y la tarea principal. Documentar una excepción cuando el flujo la necesita.
- Revisar escritorio y reflujo a 320 px, tema claro y oscuro, Español y English, orden de foco y uso con teclado.
- Comprobar que los botones se distingan del texto, que las acciones se ajusten sin desbordar y que los formularios anuncien sus errores y permitan recuperarse. Verificar también que el foco vuelva al control que abrió el diálogo.
- Confirmar antes de quitar archivos de una revisión o archivar una publicación. La confirmación indica qué versión o contenido cambia, y ofrece cancelar antes de la acción destructiva.
- Comprobar carga, vacío, error y éxito según el flujo. Conservar el acceso y los permisos existentes, y mostrar solo la información necesaria.
- Los estados 404 global y localizado comparten una composición, usan el tema y las traducciones, muestran navegación de retorno visible y no crean scroll horizontal ni ilustraciones que desplacen el mensaje.
- Revisar módulos de producción que superen 500 líneas y confirmar que cada uno mantiene una responsabilidad clara.
- Ejecutar lint, pruebas y build antes de entregar. Actualizar este manual cuando cambie una decisión compartida.
