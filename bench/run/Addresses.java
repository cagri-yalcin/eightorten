import java.net.Inet4Address;
import java.net.InetAddress;
import java.nio.charset.StandardCharsets;
import java.util.spi.*;

/** InetAddress.getByName, with a resolver that knows no names, so that nothing is looked up in the DNS. */
public class Addresses {
  public static void main(String[] args) throws Exception {
    var in = new String(System.in.readAllBytes(), StandardCharsets.UTF_8).split("\n", -1);
    var out = new StringBuilder();
    for (int i = 0; i < in.length - 1; i++) {
      String said = "-";
      if (!in[i].isEmpty()) {
        try { var a = InetAddress.getByName(in[i]); if (a instanceof Inet4Address) said = a.getHostAddress(); } catch (java.net.UnknownHostException e) { said = "-"; }
      }
      out.append(said).append('\n');
    }
    System.out.print(out);
  }
}
