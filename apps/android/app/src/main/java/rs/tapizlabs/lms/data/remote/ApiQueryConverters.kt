package rs.tapizlabs.lms.data.remote

import retrofit2.Converter
import retrofit2.Retrofit
import java.lang.reflect.Type
import java.time.OffsetDateTime
import java.time.format.DateTimeFormatter

/** Retrofit's default toString() drops :00 seconds; the API's datetime contract requires them. */
object ApiQueryConverters : Converter.Factory() {
    override fun stringConverter(type: Type, annotations: Array<out Annotation>, retrofit: Retrofit): Converter<*, String>? =
        if (type == OffsetDateTime::class.java) {
            Converter<OffsetDateTime, String> { it.format(DateTimeFormatter.ISO_OFFSET_DATE_TIME) }
        } else null
}
