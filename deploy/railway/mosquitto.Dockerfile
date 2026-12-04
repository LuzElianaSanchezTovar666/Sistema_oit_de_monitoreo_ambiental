FROM eclipse-mosquitto:2
COPY mosquitto/config/mosquitto.docker.conf mosquitto/config/acl /mosquitto/config/
COPY docker/mosquitto-entrypoint.sh /usr/local/bin/mosquitto-entrypoint.sh
EXPOSE 1883
ENTRYPOINT ["/bin/sh", "/usr/local/bin/mosquitto-entrypoint.sh"]
