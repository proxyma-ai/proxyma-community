package ai.proxyma.core.webcontent;

import org.springframework.beans.factory.ObjectProvider;

import java.io.IOException;
import java.net.Proxy;
import java.net.ProxySelector;
import java.net.SocketAddress;
import java.net.URI;
import java.util.List;

/**
 * THE PROXY FROM SETTINGS &gt; NETWORK AS A JDK {@link ProxySelector}, asked again on every request, so a download a
 * client made before the setting changed still follows it: the configured HTTP proxy, past it for the hosts the
 * no-proxy list names ({@link WebProxyProvider#bypassesProxy}), and the system's own choice where nothing is
 * configured or no provider is on the context.
 *
 * <p>For a part an add-on downloads while the application runs (its engine), which goes through the same proxy as
 * every other outbound call.
 */
public final class WebProxySelector extends ProxySelector {

    private final ObjectProvider<WebProxyProvider> provider;

    private WebProxySelector(ObjectProvider<WebProxyProvider> provider) {
        this.provider = provider;
    }

    public static ProxySelector of(ObjectProvider<WebProxyProvider> provider) {
        return new WebProxySelector(provider);
    }

    @Override
    public List<Proxy> select(URI uri) {
        WebProxyProvider p = provider == null ? null : provider.getIfAvailable();
        Proxy proxy = p == null ? null : p.getJavaProxy();
        if (proxy == null || proxy.type() != Proxy.Type.HTTP) {
            ProxySelector system = ProxySelector.getDefault();
            return system == null ? List.of(Proxy.NO_PROXY) : system.select(uri);
        }
        return List.of(p.bypassesProxy(uri.getHost()) ? Proxy.NO_PROXY : proxy);
    }

    @Override
    public void connectFailed(URI uri, SocketAddress sa, IOException ioe) {
        // The download reports its own failure.
    }
}
